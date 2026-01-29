'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import dynamic from 'next/dynamic'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
    ArrowLeft,
    Save,
    FileText,
    Clock,
    User,
    Eye,
    Edit3,
    FileDown,
    Check,
    Loader2,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import type { Note, Folder, User as UserType } from '@/types'

// Dynamic import for RichTextEditor to avoid SSR issues
const RichTextEditor = dynamic(
    () => import('@/components/editor/RichTextEditor'),
    { ssr: false, loading: () => <EditorSkeleton /> }
)

function EditorSkeleton() {
    return (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="border-b border-gray-200 dark:border-gray-700 px-4 py-3">
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    ))}
                </div>
            </div>
            <div className="p-8">
                <div className="space-y-3">
                    <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    <div className="h-4 w-full bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                    <div className="h-4 w-2/3 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                </div>
            </div>
        </div>
    )
}

interface NoteWithAccess extends Note {
    can_edit?: boolean
    access_level?: 'view' | 'write' | null
}

export default function NotePage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)
    const { user } = useAuth()
    const [note, setNote] = useState<NoteWithAccess | null>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)
    const [title, setTitle] = useState('')
    const [content, setContent] = useState<Record<string, unknown>>({})
    const [hasChanges, setHasChanges] = useState(false)

    useEffect(() => {
        fetchNote()
    }, [resolvedParams.id])

    const fetchNote = async () => {
        try {
            const response = await fetch(`/api/notes/${resolvedParams.id}`)
            const result = await response.json()

            if (result.data) {
                setNote(result.data)
                setTitle(result.data.title)
                setContent(result.data.content || { type: 'doc', content: [] })
            }
        } catch (error) {
            console.error('Error fetching note:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = useCallback(async (force: boolean = false) => {
        // Allow save if force=true (manual button click) or if hasChanges
        if ((!hasChanges && !force) || !note?.can_edit) return

        setSaving(true)
        try {
            const response = await fetch(`/api/notes/${resolvedParams.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, content }),
            })

            if (response.ok) {
                const result = await response.json()
                // Preserve can_edit and access_level from the original note
                setNote({
                    ...result.data,
                    can_edit: note.can_edit,
                    access_level: note.access_level
                })
                setHasChanges(false)
                setSaved(true)
                setTimeout(() => setSaved(false), 2000)
            }
        } catch (error) {
            console.error('Error saving note:', error)
        } finally {
            setSaving(false)
        }
    }, [hasChanges, note?.can_edit, resolvedParams.id, title, content])

    // Auto-save on content change
    useEffect(() => {
        if (!hasChanges) return

        const timer = setTimeout(() => {
            handleSave()
        }, 2000)

        return () => clearTimeout(timer)
    }, [content, hasChanges, handleSave])

    // Keyboard shortcut for save
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault()
                handleSave()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [handleSave])

    const handleExportPdf = async () => {
        try {
            const html2pdf = (await import('html2pdf.js')).default
            const element = document.querySelector('.ProseMirror') as HTMLElement | null

            if (element) {
                const opt = {
                    margin: 1,
                    filename: `${title || 'note'}.pdf`,
                    image: { type: 'jpeg' as const, quality: 0.98 },
                    html2canvas: { scale: 2 },
                    jsPDF: { unit: 'in' as const, format: 'a4', orientation: 'portrait' as const },
                }

                // Add force-light-mode class for export
                element.classList.add('force-light-mode')

                try {
                    await html2pdf().set(opt).from(element).save()
                } finally {
                    // Remove class after export
                    element.classList.remove('force-light-mode')
                }
            }
        } catch (error) {
            console.error('Error exporting PDF:', error)
            const element = document.querySelector('.editor-content')
            if (element) element.classList.remove('force-light-mode')
        }
    }

    const handleTitleChange = (newTitle: string) => {
        setTitle(newTitle)
        setHasChanges(true)
    }

    const handleContentChange = (newContent: Record<string, unknown>) => {
        setContent(newContent)
        setHasChanges(true)
    }

    const canEdit = note?.can_edit || user?.role === 'head_of_division' || user?.role === 'admin'

    return (
        <Sidebar>
            <div className="max-w-5xl mx-auto animate-fadeIn">
                {/* Header */}
                <div className="mb-6">
                    <Link
                        href={note?.folder_id ? `/folder/${note.folder_id}` : '/divisions'}
                        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Kembali ke Folder
                    </Link>

                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="flex-1">
                            {loading ? (
                                <div className="h-10 w-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-2" />
                            ) : canEdit ? (
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => handleTitleChange(e.target.value)}
                                    className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white bg-transparent border-none focus:outline-none focus:ring-0 w-full"
                                    placeholder="Judul catatan..."
                                />
                            ) : (
                                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                                    {title}
                                </h1>
                            )}

                            <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-gray-500">
                                <span className="flex items-center gap-1">
                                    <FileText className="w-4 h-4" />
                                    {(note?.folder as Folder)?.name || 'Folder'}
                                </span>
                                <span className="flex items-center gap-1">
                                    <User className="w-4 h-4" />
                                    {(note?.editor as UserType)?.name || 'Unknown'}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {note?.updated_at &&
                                        formatDistanceToNow(new Date(note.updated_at), {
                                            addSuffix: true,
                                            locale: idLocale,
                                        })}
                                </span>
                                <span
                                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${canEdit
                                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                        : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                        }`}
                                >
                                    {canEdit ? (
                                        <span className="flex items-center gap-1">
                                            <Edit3 className="w-3 h-3" />
                                            Edit Mode
                                        </span>
                                    ) : (
                                        <span className="flex items-center gap-1">
                                            <Eye className="w-3 h-3" />
                                            View Only
                                        </span>
                                    )}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Save Status */}
                            {canEdit && (
                                <div className="flex items-center gap-2 text-sm">
                                    {saving && (
                                        <span className="flex items-center gap-1 text-gray-500">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Menyimpan...
                                        </span>
                                    )}
                                    {saved && (
                                        <span className="flex items-center gap-1 text-green-500">
                                            <Check className="w-4 h-4" />
                                            Tersimpan
                                        </span>
                                    )}
                                    {hasChanges && !saving && !saved && (
                                        <span className="text-orange-500">Belum disimpan</span>
                                    )}
                                </div>
                            )}

                            {/* Save Button */}
                            {canEdit && (
                                <button
                                    onClick={() => handleSave(true)}
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Save className="w-4 h-4" />
                                    Simpan
                                </button>
                            )}

                            {/* Export PDF */}
                            <button
                                onClick={handleExportPdf}
                                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                            >
                                <FileDown className="w-4 h-4" />
                                Export PDF
                            </button>
                        </div>
                    </div>
                </div>

                {/* Editor */}
                {loading ? (
                    <EditorSkeleton />
                ) : (
                    <RichTextEditor
                        content={content}
                        onChange={handleContentChange}
                        editable={canEdit}
                        onExportPdf={handleExportPdf}
                        noteId={note?.id}
                        currentUser={user ? { name: user.name } : undefined}
                    />
                )}

                {/* Keyboard shortcut hint */}
                {canEdit && (
                    <p className="text-center text-sm text-gray-400 mt-4">
                        Tekan <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">Ctrl</kbd> +{' '}
                        <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">S</kbd> untuk menyimpan
                    </p>
                )}
            </div>
        </Sidebar>
    )
}
