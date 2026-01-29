'use client'

import { useState, useEffect } from 'react'
import { X, UserPlus, Shield, Eye, Edit3, Trash2 } from 'lucide-react'
import { useTheme } from '@/contexts/ThemeContext'
import Swal from 'sweetalert2'
import type { User, Permission, AccessLevel } from '@/types'

interface PermissionModalProps {
    isOpen: boolean
    onClose: () => void
    folderId: string
    folderName: string
    divisionId?: string
}

export default function PermissionModal({
    isOpen,
    onClose,
    folderId,
    folderName,
    divisionId,
}: PermissionModalProps) {
    const { theme } = useTheme()
    const [staffUsers, setStaffUsers] = useState<User[]>([])
    const [permissions, setPermissions] = useState<Permission[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedUser, setSelectedUser] = useState('')
    const [accessLevel, setAccessLevel] = useState<AccessLevel>('view')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (isOpen) {
            fetchData()
        }
    }, [isOpen, folderId])

    const fetchData = async () => {
        setLoading(true)
        try {
            // Include division_id in the users request
            const usersUrl = divisionId
                ? `/api/users?division_id=${divisionId}`
                : '/api/users'

            const [usersRes, permissionsRes] = await Promise.all([
                fetch(usersUrl),
                fetch(`/api/permissions?folder_id=${folderId}`),
            ])

            const usersData = await usersRes.json()
            const permissionsData = await permissionsRes.json()

            if (usersData.data) setStaffUsers(usersData.data)
            if (permissionsData.data) setPermissions(permissionsData.data)
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleGrantPermission = async () => {
        if (!selectedUser) return

        setSaving(true)
        try {
            const response = await fetch('/api/permissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: selectedUser,
                    folder_id: folderId,
                    access_level: accessLevel,
                }),
            })

            if (response.ok) {
                await fetchData()
                setSelectedUser('')
                setAccessLevel('view')
                Swal.fire({
                    icon: 'success',
                    title: 'Berhasil!',
                    text: 'Izin berhasil diberikan',
                    timer: 1500,
                    showConfirmButton: false,
                    background: theme === 'dark' ? '#1f2937' : '#ffffff',
                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                })
            } else {
                const errorData = await response.json()
                throw new Error(errorData.error || 'Failed to grant permission')
            }
        } catch (error) {
            console.error('Error granting permission:', error)
            Swal.fire({
                icon: 'error',
                title: 'Error!',
                text: error instanceof Error ? error.message : 'Gagal memberikan izin',
                background: theme === 'dark' ? '#1f2937' : '#ffffff',
                color: theme === 'dark' ? '#f3f4f6' : '#111827',
            })
        } finally {
            setSaving(false)
        }
    }

    const handleRevokePermission = async (permissionId: string) => {
        const result = await Swal.fire({
            title: 'Cabut Izin?',
            text: 'User tidak akan bisa mengakses folder ini lagi',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#ef4444',
            cancelButtonColor: '#6b7280',
            confirmButtonText: 'Ya, Cabut!',
            cancelButtonText: 'Batal',
            background: theme === 'dark' ? '#1f2937' : '#ffffff',
            color: theme === 'dark' ? '#f3f4f6' : '#111827',
        })

        if (!result.isConfirmed) return

        try {
            await fetch(`/api/permissions?id=${permissionId}`, {
                method: 'DELETE',
            })
            await fetchData()
            Swal.fire({
                icon: 'success',
                title: 'Berhasil!',
                text: 'Izin berhasil dicabut',
                timer: 1500,
                showConfirmButton: false,
                background: theme === 'dark' ? '#1f2937' : '#ffffff',
                color: theme === 'dark' ? '#f3f4f6' : '#111827',
            })
        } catch (error) {
            console.error('Error revoking permission:', error)
        }
    }

    const usersWithoutPermission = staffUsers.filter(
        (user) => !permissions.some((p) => p.user_id === user.id)
    )

    if (!isOpen) return null

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden shadow-2xl">
                {/* Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                <Shield className="w-5 h-5 text-indigo-500" />
                                Kelola Izin Akses
                            </h2>
                            <p className="text-sm text-gray-500 mt-1">
                                Folder: <span className="font-medium">{folderName}</span>
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        >
                            <X className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 max-h-[60vh] overflow-y-auto">
                    {loading ? (
                        <div className="text-center py-8">
                            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                            <p className="text-gray-500 mt-2">Memuat...</p>
                        </div>
                    ) : (
                        <>
                            {/* Add Permission Form */}
                            {usersWithoutPermission.length > 0 ? (
                                <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                                    <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                                        <UserPlus className="w-4 h-4" />
                                        Tambah Izin Baru
                                    </h3>
                                    <div className="space-y-3">
                                        <select
                                            value={selectedUser}
                                            onChange={(e) => setSelectedUser(e.target.value)}
                                            className="w-full px-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-gray-900 dark:text-white"
                                        >
                                            <option value="">Pilih staff...</option>
                                            {usersWithoutPermission.map((user) => (
                                                <option key={user.id} value={user.id}>
                                                    {user.name} ({user.email})
                                                </option>
                                            ))}
                                        </select>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setAccessLevel('view')}
                                                className={`flex-1 py-2 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${accessLevel === 'view'
                                                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600'
                                                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                                                    }`}
                                            >
                                                <Eye className="w-4 h-4" />
                                                Lihat
                                            </button>
                                            <button
                                                onClick={() => setAccessLevel('write')}
                                                className={`flex-1 py-2 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${accessLevel === 'write'
                                                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600'
                                                    : 'border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300'
                                                    }`}
                                            >
                                                <Edit3 className="w-4 h-4" />
                                                Edit
                                            </button>
                                        </div>
                                        <button
                                            onClick={handleGrantPermission}
                                            disabled={!selectedUser || saving}
                                            className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg font-medium hover:from-indigo-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {saving ? 'Menyimpan...' : 'Berikan Izin'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl">
                                    <p className="text-yellow-700 dark:text-yellow-400 text-sm">
                                        Tidak ada staff yang tersedia untuk diberi izin. Pastikan ada staff yang terdaftar di divisi ini.
                                    </p>
                                </div>
                            )}

                            {/* Current Permissions */}
                            <div>
                                <h3 className="font-medium text-gray-900 dark:text-white mb-3">
                                    Izin Saat Ini ({permissions.length})
                                </h3>
                                {permissions.length === 0 ? (
                                    <p className="text-gray-500 text-center py-4">
                                        Belum ada izin yang diberikan
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {permissions.map((permission) => (
                                            <div
                                                key={permission.id}
                                                className="flex items-center justify-between p-3 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600"
                                            >
                                                <div className="flex items-center gap-3">
                                                    {(permission.user as User)?.avatar_url ? (
                                                        <img
                                                            src={(permission.user as User).avatar_url!}
                                                            alt={(permission.user as User).name}
                                                            className="w-8 h-8 rounded-full"
                                                        />
                                                    ) : (
                                                        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
                                                            {(permission.user as User)?.name?.charAt(0)}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                                                            {(permission.user as User)?.name}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {(permission.user as User)?.email}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`px-2 py-1 rounded-full text-xs font-medium ${permission.access_level === 'write'
                                                            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                                            : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                                                            }`}
                                                    >
                                                        {permission.access_level === 'write' ? (
                                                            <span className="flex items-center gap-1">
                                                                <Edit3 className="w-3 h-3" />
                                                                Edit
                                                            </span>
                                                        ) : (
                                                            <span className="flex items-center gap-1">
                                                                <Eye className="w-3 h-3" />
                                                                Lihat
                                                            </span>
                                                        )}
                                                    </span>
                                                    <button
                                                        onClick={() => handleRevokePermission(permission.id)}
                                                        className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    )
}
