'use client'

import { useEditor, EditorContent, Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Underline from '@tiptap/extension-underline'
import Link from '@tiptap/extension-link'
import TextAlign from '@tiptap/extension-text-align'
import { Table } from '@tiptap/extension-table'
import { TableRow } from '@tiptap/extension-table-row'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCursor from '@tiptap/extension-collaboration-cursor'
import * as Y from 'yjs'
import SupabaseProvider from '@/lib/SupabaseProvider'
import { createClient } from '@supabase/supabase-js'
import {
    Bold,
    Italic,
    Underline as UnderlineIcon,
    Strikethrough,
    Code,
    Heading1,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Quote,
    Undo,
    Redo,
    AlignLeft,
    AlignCenter,
    AlignRight,
    AlignJustify,
    Link as LinkIcon,
    Table as TableIcon,
    FileDown,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

// Initialize Supabase client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

interface MenuButtonProps {
    onClick: () => void
    isActive?: boolean
    disabled?: boolean
    children: React.ReactNode
    title: string
}

function MenuButton({ onClick, isActive, disabled, children, title }: MenuButtonProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            title={title}
            className={`p-2 rounded-lg transition-all duration-200 ${isActive
                ? 'bg-indigo-500 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
            {children}
        </button>
    )
}

interface MenuBarProps {
    editor: Editor | null
    onExportPdf?: () => void
}

function MenuBar({ editor, onExportPdf }: MenuBarProps) {
    if (!editor) {
        return null
    }

    const addLink = useCallback(() => {
        const previousUrl = editor.getAttributes('link').href
        const url = window.prompt('URL', previousUrl)

        if (url === null) {
            return
        }

        if (url === '') {
            editor.chain().focus().extendMarkRange('link').unsetLink().run()
            return
        }

        editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    }, [editor])

    const addTable = useCallback(() => {
        editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    }, [editor])

    return (
        <div className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-2">
            <div className="flex flex-wrap items-center gap-1">
                {/* History */}
                <div className="flex items-center gap-1 pr-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton
                        onClick={() => editor.chain().focus().undo().run()}
                        disabled={!editor.can().undo()}
                        title="Undo (Ctrl+Z)"
                    >
                        <Undo className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().redo().run()}
                        disabled={!editor.can().redo()}
                        title="Redo (Ctrl+Y)"
                    >
                        <Redo className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Headings */}
                <div className="flex items-center gap-1 px-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                        isActive={editor.isActive('heading', { level: 1 })}
                        title="Heading 1"
                    >
                        <Heading1 className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                        isActive={editor.isActive('heading', { level: 2 })}
                        title="Heading 2"
                    >
                        <Heading2 className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                        isActive={editor.isActive('heading', { level: 3 })}
                        title="Heading 3"
                    >
                        <Heading3 className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Text Formatting */}
                <div className="flex items-center gap-1 px-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        isActive={editor.isActive('bold')}
                        title="Bold (Ctrl+B)"
                    >
                        <Bold className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        isActive={editor.isActive('italic')}
                        title="Italic (Ctrl+I)"
                    >
                        <Italic className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleUnderline().run()}
                        isActive={editor.isActive('underline')}
                        title="Underline (Ctrl+U)"
                    >
                        <UnderlineIcon className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleStrike().run()}
                        isActive={editor.isActive('strike')}
                        title="Strikethrough"
                    >
                        <Strikethrough className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleCode().run()}
                        isActive={editor.isActive('code')}
                        title="Inline Code"
                    >
                        <Code className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Alignment */}
                <div className="flex items-center gap-1 px-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton
                        onClick={() => editor.chain().focus().setTextAlign('left').run()}
                        isActive={editor.isActive({ textAlign: 'left' })}
                        title="Align Left"
                    >
                        <AlignLeft className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().setTextAlign('center').run()}
                        isActive={editor.isActive({ textAlign: 'center' })}
                        title="Align Center"
                    >
                        <AlignCenter className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().setTextAlign('right').run()}
                        isActive={editor.isActive({ textAlign: 'right' })}
                        title="Align Right"
                    >
                        <AlignRight className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
                        isActive={editor.isActive({ textAlign: 'justify' })}
                        title="Justify"
                    >
                        <AlignJustify className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Lists */}
                <div className="flex items-center gap-1 px-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleBulletList().run()}
                        isActive={editor.isActive('bulletList')}
                        title="Bullet List"
                    >
                        <List className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleOrderedList().run()}
                        isActive={editor.isActive('orderedList')}
                        title="Numbered List"
                    >
                        <ListOrdered className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton
                        onClick={() => editor.chain().focus().toggleBlockquote().run()}
                        isActive={editor.isActive('blockquote')}
                        title="Quote"
                    >
                        <Quote className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Insert */}
                <div className="flex items-center gap-1 px-2 border-r border-gray-200 dark:border-gray-700">
                    <MenuButton onClick={addLink} isActive={editor.isActive('link')} title="Insert Link">
                        <LinkIcon className="w-4 h-4" />
                    </MenuButton>
                    <MenuButton onClick={addTable} title="Insert Table">
                        <TableIcon className="w-4 h-4" />
                    </MenuButton>
                </div>

                {/* Export */}
                {onExportPdf && (
                    <div className="flex items-center gap-1 pl-2">
                        <MenuButton onClick={onExportPdf} title="Export to PDF">
                            <FileDown className="w-4 h-4" />
                        </MenuButton>
                    </div>
                )}
            </div>
        </div>
    )
}

interface RichTextEditorProps {
    content: Record<string, unknown>
    onChange?: (content: Record<string, unknown>) => void
    editable?: boolean
    onExportPdf?: () => void
    noteId?: string
    currentUser?: { name: string; color?: string }
}

// Random color generator for cursors
const getRandomColor = () => {
    const colors = ['#958DF1', '#F98181', '#FBBC88', '#FAF594', '#70CFF8', '#94FADB', '#B9F18D']
    return colors[Math.floor(Math.random() * colors.length)]
}

export default function RichTextEditor({
    content,
    onChange,
    editable = true,
    onExportPdf,
    noteId,
    currentUser
}: RichTextEditorProps) {
    const editorRef = useRef<HTMLDivElement>(null)
    const [provider, setProvider] = useState<SupabaseProvider | null>(null)
    const [ydoc, setYdoc] = useState<Y.Doc | null>(null)
    const [isConnecting, setIsConnecting] = useState(false)
    const [isSyncing, setIsSyncing] = useState(false)

    // Initialize Y.js and Provider
    useEffect(() => {
        if (!noteId) return

        setIsConnecting(true)
        setIsSyncing(true)
        const doc = new Y.Doc()
        setYdoc(doc)

        // Using Custom SupabaseProvider (Broadcast Only)
        // This avoids DB persistence requirements of 'y-supabase' package
        const newProvider = new SupabaseProvider(doc, supabase, {
            channel: `note_collab_${noteId}`,
        })

        // Listeners for connection status
        newProvider.on('connect', () => {
            console.log('[Collab] Connected to channel')
            setIsConnecting(false)
        })
        newProvider.on('disconnect', () => {
            console.log('[Collab] Disconnected from channel')
            setIsConnecting(false)
        })
        newProvider.on('synced', () => {
            console.log('[Collab] Synced with other clients')
            setIsSyncing(false)
        })

        setProvider(newProvider)

        return () => {
            newProvider.destroy()
            doc.destroy()
        }
    }, [noteId])

    // Update user info in provider awareness
    useEffect(() => {
        if (provider && currentUser) {
            provider.awareness.setLocalStateField('user', {
                name: currentUser.name,
                color: currentUser.color || getRandomColor(),
            })
        }
    }, [provider, currentUser])

    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3],
                },
                history: false, // Collaboration extension handles history
            }),
            Placeholder.configure({
                placeholder: 'Start writing your note...',
            }),
            Underline,
            Link.configure({
                openOnClick: true,
                HTMLAttributes: {
                    class: 'text-indigo-500 underline hover:text-indigo-600',
                },
            }),
            TextAlign.configure({
                types: ['heading', 'paragraph'],
            }),
            Table.configure({
                resizable: true,
            }),
            TableRow,
            TableHeader,
            TableCell,
            // Collaboration Extensions
            ...(ydoc && provider ? [
                Collaboration.configure({
                    document: ydoc,
                }),
                CollaborationCursor.configure({
                    provider: provider,
                    user: {
                        name: currentUser?.name || 'Anonymous',
                        color: currentUser?.color || getRandomColor(),
                    },
                }),
            ] : []),
        ],
        // Initial content strategy
        content: null,
        editable: editable,
        onUpdate: ({ editor, transaction }) => {
            // Only trigger onChange for local edits, not remote Y.js sync
            // Remote updates have 'y-sync$' meta set by the Collaboration extension
            const isRemoteUpdate = transaction.getMeta('y-sync$')

            if (onChange && !isRemoteUpdate) {
                console.log('[Collab] Local change detected, triggering save')
                onChange(editor.getJSON())
            }
        },
        editorProps: {
            attributes: {
                class:
                    'prose prose-lg dark:prose-invert max-w-none focus:outline-none min-h-[500px] px-8 py-6',
            },
        },
    }, [ydoc, provider])

    // Handle initial content seeding only after sync is complete
    useEffect(() => {
        if (!editor || !content || !ydoc || !provider) return

        const seedContentIfNeeded = () => {
            // Only seed if the Y.js doc is truly empty after receiving sync from other clients
            if (editor.isEmpty && content && Object.keys(content).length > 0) {
                const contentData = content as any
                const isContentEmpty = !contentData.content || contentData.content.length === 0;
                if (!isContentEmpty) {
                    // Seed with content from API since no other client had content
                    editor.commands.setContent(content)
                }
            }
        }

        // If already synced (e.g., first client after timeout), seed immediately
        if (provider.synced) {
            seedContentIfNeeded()
        } else {
            // Wait for sync_response from other clients before deciding to seed
            provider.once('synced', seedContentIfNeeded)
        }

        return () => {
            provider.off('synced', seedContentIfNeeded)
        }
    }, [editor, content, ydoc, provider])

    // Update editable state
    useEffect(() => {
        if (editor) {
            editor.setEditable(editable)
        }
    }, [editor, editable])

    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden relative">
            <style jsx global>{`
                .collaboration-cursor__caret {
                    border-left: 1px solid #0d0d0d;
                    border-right: 1px solid #0d0d0d;
                    margin-left: -1px;
                    margin-right: -1px;
                    pointer-events: none;
                    position: relative;
                    word-break: normal;
                }
                .collaboration-cursor__label {
                    border-radius: 3px 3px 3px 0;
                    color: #fff;
                    font-size: 12px;
                    font-style: normal;
                    font-weight: 600;
                    left: -1px;
                    line-height: normal;
                    padding: 0.1rem 0.3rem;
                    position: absolute;
                    top: -1.4em;
                    user-select: none;
                    white-space: nowrap;
                    background-color: #0d0d0d;
                }
            `}</style>

            {((isConnecting || isSyncing) && noteId) && (
                <div className="absolute top-0 right-0 p-2 text-xs text-gray-500 z-20 bg-white/50 dark:bg-gray-800/50 backdrop-blur rounded-bl-lg">
                    {isConnecting ? 'Connecting...' : 'Syncing...'}
                </div>
            )}

            {editable && <MenuBar editor={editor} onExportPdf={onExportPdf} />}
            <div ref={editorRef} className="editor-content">
                <EditorContent editor={editor} />
            </div>
        </div>
    )
}
