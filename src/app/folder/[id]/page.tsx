'use client'

import { useState, useEffect, use } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Swal from 'sweetalert2'
import {
    FolderOpen,
    Plus,
    ArrowLeft,
    Clock,
    Search,
    Trash2,
    Eye,
    Edit3,
    Briefcase,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import type { Folder, Project } from '@/types'

interface FolderWithAccess extends Folder {
    access_level?: 'view' | 'write' | null
    can_edit?: boolean
}

export default function FolderPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params)
    const { user } = useAuth()
    const router = useRouter()
    const { theme } = useTheme()

    const [folder, setFolder] = useState<FolderWithAccess | null>(null)
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')

    // Create Project State
    const [isCreatingProject, setIsCreatingProject] = useState(false)
    const [newProjectName, setNewProjectName] = useState('')

    useEffect(() => {
        fetchData()
    }, [resolvedParams.id])

    const fetchData = async () => {
        try {
            const [foldersRes, projectsRes] = await Promise.all([
                fetch('/api/folders'),
                fetch(`/api/projects?folder_id=${resolvedParams.id}`),
            ])

            const foldersData = await foldersRes.json()
            const projectsData = await projectsRes.json()

            const currentFolder = foldersData.data?.find((f: Folder) => f.id === resolvedParams.id)
            if (currentFolder) setFolder(currentFolder)
            if (projectsData.data) setProjects(projectsData.data)
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateProject = async () => {
        if (!newProjectName.trim()) return

        try {
            const response = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: newProjectName,
                    folder_id: resolvedParams.id,
                }),
            })

            if (response.ok) {
                const result = await response.json()
                // Refresh list or add to state
                setProjects(prev => [result.data, ...prev])
                setIsCreatingProject(false)
                setNewProjectName('')

                Swal.fire({
                    title: 'Berhasil!',
                    text: 'Project berhasil dibuat',
                    icon: 'success',
                    timer: 1500,
                    showConfirmButton: false,
                    background: theme === 'dark' ? '#1f2937' : '#ffffff',
                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                })
            } else {
                const errorData = await response.json()
                Swal.fire({
                    title: 'Gagal!',
                    text: errorData.error || 'Gagal membuat project',
                    icon: 'error',
                    background: theme === 'dark' ? '#1f2937' : '#ffffff',
                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                })
            }
        } catch (error) {
            console.error('Error creating project:', error)
        }
    }

    // Is Admin or Head of Division
    const canCreateProject = user?.role === 'head_of_division' || user?.role === 'admin'
    // Edit access on folder roughly translates to viewing for now, but project creation is strict

    const filteredProjects = projects.filter((project) =>
        project.name.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Access level display
    const accessLevel = folder?.access_level // 'view' or 'write'

    return (
        <Sidebar>
            <div className="max-w-7xl mx-auto animate-fadeIn">
                {/* Header */}
                <div className="mb-8">
                    <Link
                        href="/divisions"
                        className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Kembali ke Daftar Folder
                    </Link>

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                <FolderOpen className="w-7 h-7 text-white" />
                            </div>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                                    {loading ? (
                                        <span className="inline-block w-48 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                                    ) : (
                                        folder?.name || 'Folder'
                                    )}
                                </h1>
                                {folder?.description && (
                                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                                        {folder.description}
                                    </p>
                                )}
                                <div className="flex items-center gap-2 mt-2">
                                    <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${accessLevel === 'write'
                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                            }`}
                                    >
                                        {accessLevel === 'write' ? (
                                            <span className="flex items-center gap-1">
                                                <Edit3 className="w-3 h-3" />
                                                Dapat Mengedit
                                            </span>
                                        ) : (
                                            <span className="flex items-center gap-1">
                                                <Eye className="w-3 h-3" />
                                                Hanya Lihat
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>
                        </div>
                        {canCreateProject && (
                            <button
                                onClick={() => setIsCreatingProject(true)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5"
                            >
                                <Plus className="w-5 h-5" />
                                Project Baru
                            </button>
                        )}
                    </div>
                </div>

                {/* Create Project Modal */}
                {isCreatingProject && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Buat Project Baru
                            </h2>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Nama Project
                                </label>
                                <input
                                    type="text"
                                    value={newProjectName}
                                    onChange={(e) => setNewProjectName(e.target.value)}
                                    placeholder="Masukkan nama project..."
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    autoFocus
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleCreateProject()
                                    }}
                                />
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => setIsCreatingProject(false)}
                                    className="flex-1 py-2.5 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleCreateProject}
                                    disabled={!newProjectName.trim()}
                                    className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all disabled:opacity-50"
                                >
                                    Buat Project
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
                        placeholder="Cari project..."
                        className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                </div>

                {/* Projects List */}
                {loading ? (
                    <div className="space-y-4">
                        {[1, 2, 3, 4].map((i) => (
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
                ) : filteredProjects.length === 0 ? (
                    <div className="text-center py-16">
                        <Briefcase className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            {searchQuery ? 'Tidak ditemukan' : 'Belum ada project'}
                        </h3>
                        <p className="text-gray-500 mb-4">
                            {searchQuery
                                ? 'Coba kata kunci lain'
                                : canCreateProject
                                    ? 'Buat project pertama Anda'
                                    : 'Project akan muncul di sini'}
                        </p>
                        {canCreateProject && !searchQuery && (
                            <button
                                onClick={() => setIsCreatingProject(true)}
                                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium"
                            >
                                <Plus className="w-5 h-5" />
                                Buat Project
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredProjects.map((project) => (
                            <div
                                key={project.id}
                                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden card-hover group"
                            >
                                <Link href={`/project/${project.id}`} className="flex items-center justify-between p-6">
                                    <div className="flex items-center gap-4 flex-1">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                            <Briefcase className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white text-lg group-hover:text-indigo-500 transition-colors">
                                                {project.name}
                                            </h3>
                                            <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {formatDistanceToNow(new Date(project.created_at), {
                                                        addSuffix: true,
                                                        locale: idLocale,
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </Sidebar>
    )
}
