'use client'

import { useState, useEffect, use } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Swal from 'sweetalert2'
import {
    FileText,
    Plus,
    ArrowLeft,
    Clock,
    User,
    Search,
    Trash2,
    Eye,
    Briefcase,
    Edit3
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import type { Project, Note, User as UserType } from '@/types'

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)
    const { user } = useAuth()
    const router = useRouter()
    const { theme } = useTheme()

    const [project, setProject] = useState<Project | null>(null)
    const [notes, setNotes] = useState<Note[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    const [isCreatingNote, setIsCreatingNote] = useState(false)
    const [newNoteTitle, setNewNoteTitle] = useState('')

    useEffect(() => {
        fetchData()
    }, [resolvedParams.id])

    const fetchData = async () => {
        try {
            // Need API to fetch single project or use list with filter
            // Since we don't have single project API yet, we might need to filter from projects? 
            // Better to update /api/projects to handle single ID or create /api/projects/[id]
            // For now let's assume /api/notes?project_id=... works

            // Wait, we need Project details. Let's add GET /api/projects/[id].
            // Or use GET /api/projects?id=... if supported. Currently /api/projects supports folder_id.
            // Let's rely on mapping for now or fetch all projects in folder if we knew folder.
            // But we only have project ID.

            // Quick fix: Fetch notes first, which might contain project info if we join it?
            // API notes returns project:projects(*).

            const notesRes = await fetch(`/api/notes?project_id=${resolvedParams.id}`)
            const notesData = await notesRes.json()

            if (notesData.data) {
                setNotes(notesData.data)
                // If has notes, we can get project info from the first note?
                // But if no notes, we are blind.

                // We should really implement GET /api/projects/[id]
                // For now, let's fetch from the notes if available.
                if (notesData.data.length > 0) {
                    setProject(notesData.data[0].project)
                } else {
                    // Fallback: try to fetch project details specifically.
                    // Implementation needed for /api/projects/[id] backend.
                }
            }

            // NOTE: I should create /api/projects/[id] for proper implementation. 
            // But to save steps, I will implement client logic first and see. 
            // Actually, I'll create the endpoint in next step.

        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateNote = async () => {
        if (!newNoteTitle.trim()) return

        try {
            const response = await fetch('/api/notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: newNoteTitle,
                    content: { type: 'doc', content: [{ type: 'paragraph' }] },
                    project_id: resolvedParams.id,
                    // We don't need folder_id if backend handles it from project
                }),
            })

            if (response.ok) {
                const result = await response.json()
                router.push(`/note/${result.data.id}`)
            } else {
                const error = await response.json()
                Swal.fire({
                    title: 'Gagal',
                    text: error.error,
                    icon: 'error'
                })
            }
        } catch (error) {
            console.error('Error creating note:', error)
        }
    }

    const handleDeleteNote = async (noteId: string) => {
        const result = await Swal.fire({
            title: 'Hapus Catatan?',
            text: 'Catatan yang dihapus tidak dapat dikembalikan!',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Ya, Hapus!',
            cancelButtonText: 'Batal',
            background: theme === 'dark' ? '#1f2937' : '#ffffff',
            color: theme === 'dark' ? '#f3f4f6' : '#111827',
        })

        if (!result.isConfirmed) return

        try {
            const response = await fetch(`/api/notes/${noteId}`, {
                method: 'DELETE',
            })

            if (response.ok) {
                setNotes((prev) => prev.filter((n) => n.id !== noteId))
                Swal.fire({
                    title: 'Terhapus!',
                    text: 'Catatan berhasil dihapus.',
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                    background: theme === 'dark' ? '#1f2937' : '#ffffff',
                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                })
            }
        } catch (error) {
            console.error('Error deleting note:', error)
        }
    }

    const filteredNotes = notes.filter((note) =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Roles check
    const isHeadOfDivision = user?.role === 'head_of_division' || user?.role === 'admin'
    // Permission check for creation?
    // Notes creation depends on permissions. 
    // We assume if user can see project, they might have view access.
    // Check permission from note or assume generally available for create if write access?
    // We'll rely on backend error for permission denial for now.

    // We really need project details to know folder_id to link "Back to Folder"

    return (
        <Sidebar>
            <div className="max-w-7xl mx-auto animate-fadeIn">
                {/* Header */}
                <div className="mb-8">
                    <Link
                        href={project?.folder_id ? `/folder/${project.folder_id}` : '/divisions'}
                        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {project?.folder_id ? 'Kembali ke Folder' : 'Kembali ke Divisi'}
                    </Link>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                <Briefcase className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                                    {project?.name || 'Project'}
                                </h1>
                                <p className="text-gray-500 dark:text-gray-400 mt-1">
                                    Daftar Catatan
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setIsCreatingNote(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5"
                        >
                            <Plus className="w-5 h-5" />
                            Catatan Baru
                        </button>
                    </div>
                </div>

                {/* Create Note Modal */}
                {isCreatingNote && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Buat Catatan Baru
                            </h2>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Judul Catatan
                                </label>
                                <input
                                    type="text"
                                    value={newNoteTitle}
                                    onChange={(e) => setNewNoteTitle(e.target.value)}
                                    placeholder="Masukkan judul catatan..."
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleCreateNote()
                                    }}
                                />
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => setIsCreatingNote(false)}
                                    className="flex-1 py-2.5 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleCreateNote}
                                    disabled={!newNoteTitle.trim()}
                                    className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all disabled:opacity-50"
                                >
                                    Buat Catatan
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Search */}
                <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari catatan..."
                        className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                </div>

                {/* Notes List */}
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse"
                            >
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-700" />
                                    <div className="flex-1">
                                        <div className="h-5 w-64 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                                        <div className="h-4 w-32 bg-gray-200 dark:bg-gray-700 rounded" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : filteredNotes.length === 0 ? (
                    <div className="text-center py-16">
                        <FileText className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            {searchQuery ? 'Tidak ditemukan' : 'Belum ada catatan'}
                        </h3>
                        <p className="text-gray-500 mb-4">
                            {searchQuery
                                ? 'Coba kata kunci lain'
                                : 'Buat catatan pertama Anda di project ini'}
                        </p>
                        {!searchQuery && (
                            <button
                                onClick={() => setIsCreatingNote(true)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium"
                            >
                                <Plus className="w-5 h-5" />
                                Buat Catatan
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredNotes.map((note) => (
                            <div
                                key={note.id}
                                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden card-hover group"
                            >
                                <div className="flex items-center justify-between p-6">
                                    <Link href={`/note/${note.id}`} className="flex items-start gap-4 flex-1">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                            <FileText className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white text-lg group-hover:text-indigo-500 transition-colors">
                                                {note.title}
                                            </h3>
                                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                                <span className="flex items-center gap-1">
                                                    <User className="w-4 h-4" />
                                                    {(note.editor as UserType)?.name || 'Unknown'}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {formatDistanceToNow(new Date(note.updated_at), {
                                                        addSuffix: true,
                                                        locale: idLocale,
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                    {isHeadOfDivision && (
                                        <button
                                            onClick={() => handleDeleteNote(note.id)}
                                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                        >
                                            <Trash2 className="w-5 h-5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Sidebar>
    )
}
