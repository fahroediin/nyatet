import { Doc, applyUpdate, encodeStateAsUpdate } from 'yjs'
import { Awareness, encodeAwarenessUpdate, applyAwarenessUpdate } from 'y-protocols/awareness'
import { SupabaseClient, RealtimeChannel, REALTIME_LISTEN_TYPES } from '@supabase/supabase-js'
import { EventEmitter } from 'events'

export default class SupabaseProvider extends EventEmitter {
    public doc: Doc
    public awareness: Awareness
    public connected: boolean = false
    private channel: RealtimeChannel | null = null
    private supabase: SupabaseClient
    private config: { channel: string }

    constructor(doc: Doc, supabase: SupabaseClient, config: { channel: string }) {
        super()
        this.doc = doc
        this.supabase = supabase
        this.config = config
        this.awareness = new Awareness(doc)

        this.on('connect', this.onConnect)
        this.on('disconnect', this.onDisconnect)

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
        if (this.channel) {
            this.supabase.removeChannel(this.channel)
            this.channel = null
        }
    }

    // Handle local Yjs update -> Broadcast
    private onDocumentUpdate(update: Uint8Array, origin: any) {
        if (origin !== this && this.channel) {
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
        // Send local awareness immediately
        if (this.awareness.getLocalState() !== null) {
            const awarenessUpdate = encodeAwarenessUpdate(this.awareness, [this.doc.clientID])
            this.onAwarenessUpdate({ added: [this.doc.clientID], updated: [], removed: [] }, this)
        }
    }

    private onDisconnect() {
        this.connected = false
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
