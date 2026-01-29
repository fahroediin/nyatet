'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import PermissionModal from '@/components/permissions/PermissionModal'
import {
    Building2,
    FolderOpen,
    Plus,
    ChevronRight,
    Shield,
    Clock,
    User,
    Search,
    Eye,
    Edit3,
    Lock,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import type { Division, Folder } from '@/types'

interface FolderWithAccess extends Folder {
    access_level?: 'view' | 'write' | null
    has_access?: boolean
}

export default function DivisionsPage() {
    const { user } = useAuth()
    const [divisions, setDivisions] = useState<Division[]>([])
    const [folders, setFolders] = useState<FolderWithAccess[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedDivision, setSelectedDivision] = useState<string | null>(null)
    const [isCreatingFolder, setIsCreatingFolder] = useState(false)
    const [newFolderName, setNewFolderName] = useState('')
    const [newFolderDescription, setNewFolderDescription] = useState('')
    const [permissionModal, setPermissionModal] = useState<{ isOpen: boolean; folderId: string; folderName: string; divisionId: string }>({
        isOpen: false,
        folderId: '',
        folderName: '',
        divisionId: '',
    })

    useEffect(() => {
        fetchData()
    }, [user])

    const isAdmin = user?.role === 'admin'

    const fetchData = async () => {
        try {
            const [divisionsRes, foldersRes] = await Promise.all([
                fetch('/api/divisions'),
                fetch('/api/folders'),
            ])

            const divisionsData = await divisionsRes.json()
            const foldersData = await foldersRes.json()

            // For non-admin users, filter to only show their division
            let filteredDivisions = divisionsData.data || []
            if (!isAdmin && user?.division_id) {
                filteredDivisions = filteredDivisions.filter((d: Division) => d.id === user.division_id)
            }

            setDivisions(filteredDivisions)
            if (foldersData.data) {
                setFolders(foldersData.data)
                // Auto-select user's division or first available
                if (user?.division_id) {
                    setSelectedDivision(user.division_id)
                } else if (filteredDivisions.length > 0) {
                    setSelectedDivision(filteredDivisions[0].id)
                }
            }
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCreateFolder = async () => {
        if (!newFolderName.trim() || !selectedDivision) return

        try {
            const response = await fetch('/api/folders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: newFolderName,
                    description: newFolderDescription,
                    division_id: selectedDivision,
                }),
            })

            if (response.ok) {
                const result = await response.json()
                setFolders((prev) => [...prev, { ...result.data, has_access: true, access_level: 'write' }])
                setNewFolderName('')
                setNewFolderDescription('')
                setIsCreatingFolder(false)
            }
        } catch (error) {
            console.error('Error creating folder:', error)
        }
    }

    const filteredFolders = folders.filter((folder) => {
        const matchesDivision = selectedDivision ? folder.division_id === selectedDivision : true
        const matchesSearch = folder.name.toLowerCase().includes(searchQuery.toLowerCase())
        return matchesDivision && matchesSearch
    })

    const isHeadOfDivision = user?.role === 'head_of_division' || user?.role === 'admin'

    return (
        <Sidebar>
            <div className="max-w-7xl mx-auto animate-fadeIn">
                {/* Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                            <Building2 className="w-8 h-8 text-indigo-500" />
                            Divisi & Folder
                        </h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">
                            Kelola folder dan catatan dalam divisi Anda
                        </p>
                    </div>
                    {isHeadOfDivision && (
                        <button
                            onClick={() => setIsCreatingFolder(true)}
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/30 hover:-translate-y-0.5"
                        >
                            <Plus className="w-5 h-5" />
                            Folder Baru
                        </button>
                    )}
                </div>

                {/* Create Folder Modal */}
                {isCreatingFolder && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Buat Folder Baru
                            </h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Nama Folder
                                    </label>
                                    <input
                                        type="text"
                                        value={newFolderName}
                                        onChange={(e) => setNewFolderName(e.target.value)}
                                        placeholder="Masukkan nama folder..."
                                        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Deskripsi (opsional)
                                    </label>
                                    <textarea
                                        value={newFolderDescription}
                                        onChange={(e) => setNewFolderDescription(e.target.value)}
                                        placeholder="Masukkan deskripsi folder..."
                                        rows={3}
                                        className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                                    />
                                </div>
                            </div>
                            <div className="flex gap-3 mt-6">
                                <button
                                    onClick={() => setIsCreatingFolder(false)}
                                    className="flex-1 py-2.5 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    onClick={handleCreateFolder}
                                    disabled={!newFolderName.trim()}
                                    className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl font-medium hover:from-indigo-600 hover:to-purple-700 transition-all disabled:opacity-50"
                                >
                                    Buat Folder
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Division Tabs */}
                <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                    {divisions.map((division) => (
                        <button
                            key={division.id}
                            onClick={() => setSelectedDivision(division.id)}
                            className={`px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all ${selectedDivision === division.id
                                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg'
                                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'
                                }`}
                        >
                            {division.name}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="relative mb-6">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari folder..."
                        className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                </div>

                {/* Folders Grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div
                                key={i}
                                className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 animate-pulse"
                            >
                                <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-700 mb-4" />
                                <div className="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                                <div className="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                            </div>
                        ))}
                    </div>
                ) : filteredFolders.length === 0 ? (
                    <div className="text-center py-16">
                        <FolderOpen className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                            {searchQuery ? 'Tidak ditemukan' : 'Belum ada folder'}
                        </h3>
                        <p className="text-gray-500 mb-4">
                            {searchQuery
                                ? 'Coba kata kunci lain'
                                : isHeadOfDivision
                                    ? 'Buat folder pertama untuk mulai'
                                    : 'Hubungi Head of Division untuk mendapat akses'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredFolders.map((folder) => (
                            <div
                                key={folder.id}
                                className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden card-hover group"
                            >
                                <Link
                                    href={folder.has_access ? `/folder/${folder.id}` : '#'}
                                    className={`block p-6 ${!folder.has_access && 'pointer-events-none opacity-60'}`}
                                >
                                    <div className="flex items-start justify-between mb-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg">
                                            <FolderOpen className="w-6 h-6 text-white" />
                                        </div>
                                        {folder.has_access ? (
                                            <span
                                                className={`px-2.5 py-1 rounded-full text-xs font-medium ${folder.access_level === 'write'
                                                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                    }`}
                                            >
                                                {folder.access_level === 'write' ? (
                                                    <span className="flex items-center gap-1">
                                                        <Edit3 className="w-3 h-3" />
                                                        Edit
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1">
                                                        <Eye className="w-3 h-3" />
                                                        View
                                                    </span>
                                                )}
                                            </span>
                                        ) : (
                                            <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400 flex items-center gap-1">
                                                <Lock className="w-3 h-3" />
                                                Tidak ada akses
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-1 group-hover:text-indigo-500 transition-colors">
                                        {folder.name}
                                    </h3>
                                    {folder.description && (
                                        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">
                                            {folder.description}
                                        </p>
                                    )}
                                    <div className="flex items-center gap-4 text-sm text-gray-500">
                                        <span className="flex items-center gap-1">
                                            <Clock className="w-4 h-4" />
                                            {formatDistanceToNow(new Date(folder.created_at), {
                                                addSuffix: true,
                                                locale: idLocale,
                                            })}
                                        </span>
                                    </div>
                                </Link>
                                {isHeadOfDivision && (
                                    <div className="px-6 pb-4">
                                        <button
                                            onClick={() =>
                                                setPermissionModal({
                                                    isOpen: true,
                                                    folderId: folder.id,
                                                    folderName: folder.name,
                                                    divisionId: folder.division_id,
                                                })
                                            }
                                            className="w-full py-2 flex items-center justify-center gap-2 text-sm text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-colors"
                                        >
                                            <Shield className="w-4 h-4" />
                                            Kelola Izin
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Permission Modal */}
                <PermissionModal
                    isOpen={permissionModal.isOpen}
                    onClose={() => setPermissionModal({ isOpen: false, folderId: '', folderName: '', divisionId: '' })}
                    folderId={permissionModal.folderId}
                    folderName={permissionModal.folderName}
                    divisionId={permissionModal.divisionId}
                />
            </div>
        </Sidebar>
    )
}
