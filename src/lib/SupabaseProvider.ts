import { Doc, applyUpdate, encodeStateAsUpdate } from 'yjs'
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from 'y-protocols/awareness'
import { SupabaseClient, RealtimeChannel, REALTIME_LISTEN_TYPES } from '@supabase/supabase-js'
import { EventEmitter } from 'events'

export default class SupabaseProvider extends EventEmitter {
    public doc: Doc
    public awareness: Awareness
    public connected: boolean = false
    public synced: boolean = false
    private channel: RealtimeChannel | null = null
    private supabase: SupabaseClient
    private config: { channel: string }
    private syncTimeout: ReturnType<typeof setTimeout> | null = null

    constructor(doc: Doc, supabase: SupabaseClient, config: { channel: string }) {
        super()
        this.doc = doc
        this.supabase = supabase
        this.config = config
        this.awareness = new Awareness(doc)

        this.on('connect', this.onConnect.bind(this))
        this.on('disconnect', this.onDisconnect.bind(this))

        // Listen to local Yjs updates and broadcast them
        this.doc.on('update', this.onDocumentUpdate.bind(this))
        // Listen to local awareness updates and broadcast them
        this.awareness.on('update', this.onAwarenessUpdate.bind(this))

        this.connect()
    }

    // Connect to Supabase Realtime
    private connect() {
        this.channel = this.supabase.channel(this.config.channel)

        this.channel
            .on(REALTIME_LISTEN_TYPES.BROADCAST, { event: 'message' }, ({ payload }) => {
                this.onMessage(Uint8Array.from(payload as number[]))
            })
            .on(REALTIME_LISTEN_TYPES.BROADCAST, { event: 'awareness' }, ({ payload }) => {
                this.onAwareness(Uint8Array.from(payload as number[]))
            })
            // Handle sync_request from new clients
            .on(REALTIME_LISTEN_TYPES.BROADCAST, { event: 'sync_request' }, ({ payload }) => {
                this.onSyncRequest(payload as { clientId: number })
            })
            // Handle sync_response from existing clients
            .on(REALTIME_LISTEN_TYPES.BROADCAST, { event: 'sync_response' }, ({ payload }) => {
                this.onSyncResponse(payload as { state: number[], clientId: number })
            })
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    this.emit('connect', this)
                }
                if (status === 'CLOSED' || status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
                    this.emit('disconnect', this)
                }
            })
    }

    private disconnect() {
        if (this.syncTimeout) {
            clearTimeout(this.syncTimeout)
            this.syncTimeout = null
        }
        if (this.channel) {
            this.supabase.removeChannel(this.channel)
            this.channel = null
        }
    }

    // Handle local Yjs update -> Broadcast
    private onDocumentUpdate(update: Uint8Array, origin: any) {
        // Only broadcast if synced and origin is not from remote
        if (origin !== this && this.channel && this.synced) {
            this.channel.send({
                type: 'broadcast',
                event: 'message',
                payload: Array.from(update),
            })
        }
    }

    // Handle local Awareness update -> Broadcast
    private onAwarenessUpdate({ added, updated, removed }: any, origin: any) {
        const changedClients = added.concat(updated).concat(removed)
        const awarenessUpdate = encodeAwarenessUpdate(this.awareness, changedClients)

        if (this.channel) {
            this.channel.send({
                type: 'broadcast',
                event: 'awareness',
                payload: Array.from(awarenessUpdate),
            })
        }
    }

    private onConnect() {
        this.connected = true

        // Request sync from existing clients
        if (this.channel) {
            this.channel.send({
                type: 'broadcast',
                event: 'sync_request',
                payload: { clientId: this.doc.clientID },
            })
        }

        // Set a timeout - if no sync response is received, consider ourselves synced
        // This handles the case where we are the first client
        this.syncTimeout = setTimeout(() => {
            if (!this.synced) {
                this.synced = true
                this.emit('synced', this)
            }
        }, 1000) // Wait 1 second for sync responses

        // Send local awareness immediately
        if (this.awareness.getLocalState() !== null) {
            this.onAwarenessUpdate({ added: [this.doc.clientID], updated: [], removed: [] }, this)
        }
    }

    private onDisconnect() {
        this.connected = false
        this.synced = false
    }

    // Handle sync request from new client - send our full state
    private onSyncRequest(payload: { clientId: number }) {
        // Don't respond to our own sync request
        if (payload.clientId === this.doc.clientID) return

        // Send full state to the requesting client
        if (this.channel && this.synced) {
            const fullState = encodeStateAsUpdate(this.doc)
            this.channel.send({
                type: 'broadcast',
                event: 'sync_response',
                payload: {
                    state: Array.from(fullState),
                    clientId: this.doc.clientID
                },
            })
        }
    }

    // Handle sync response from existing client - apply their state
    private onSyncResponse(payload: { state: number[], clientId: number }) {
        // Don't apply our own state
        if (payload.clientId === this.doc.clientID) return

        try {
            const state = Uint8Array.from(payload.state)
            applyUpdate(this.doc, state, this)

            // Clear sync timeout and mark as synced
            if (this.syncTimeout) {
                clearTimeout(this.syncTimeout)
                this.syncTimeout = null
            }

            if (!this.synced) {
                this.synced = true
                this.emit('synced', this)
            }
        } catch (err) {
            console.error('Error applying sync response:', err)
        }
    }

    // Handle incoming broadcast message (Yjs update)
    private onMessage(message: Uint8Array) {
        try {
            // Apply update to local doc
            applyUpdate(this.doc, message, this)
        } catch (err) {
            console.error(err)
        }
    }

    // Handle incoming awareness
    private onAwareness(message: Uint8Array) {
        applyAwarenessUpdate(this.awareness, message, this)
    }

    public destroy() {
        this.disconnect()
        this.doc.off('update', this.onDocumentUpdate)
        this.awareness.off('update', this.onAwarenessUpdate)
        this.removeAllListeners()
    }
}
