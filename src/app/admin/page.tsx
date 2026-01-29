'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from '@/contexts/ThemeContext'
import { useRouter } from 'next/navigation'
import Swal from 'sweetalert2'
import {
    Users,
    Shield,
    Search,
    UserCheck,
    UserX,
    Crown,
    User as UserIcon,
} from 'lucide-react'
import type { User, Division } from '@/types'

export default function AdminPage() {
    const { user } = useAuth()
    const { theme } = useTheme()
    const router = useRouter()
    const [users, setUsers] = useState<User[]>([])
    const [divisions, setDivisions] = useState<Division[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState('')
    const [filterRole, setFilterRole] = useState<string>('all')
    const [filterDivision, setFilterDivision] = useState<string>('all')

    useEffect(() => {
        // Redirect non-admin users
        if (user && user.role !== 'admin') {
            router.push('/dashboard')
            return
        }
        fetchData()
    }, [user, router])

    const fetchData = async () => {
        try {
            const [usersRes, divisionsRes] = await Promise.all([
                fetch('/api/admin/users'),
                fetch('/api/divisions'),
            ])

            const usersData = await usersRes.json()
            const divisionsData = await divisionsRes.json()

            if (usersData.data) setUsers(usersData.data)
            if (divisionsData.data) setDivisions(divisionsData.data)
        } catch (error) {
            console.error('Error fetching data:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleUpdateUser = async (userId: string, updates: { role?: string; division_id?: string | null }) => {
        try {
            const response = await fetch('/api/admin/users', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: userId, ...updates }),
            })

            if (response.ok) {
                fetchData()
                Swal.fire({
                    icon: 'success',
                    title: 'Berhasil!',
                    text: 'Data user berhasil diperbarui',
                    timer: 1500,
                    showConfirmButton: false,
                    background: theme === 'dark' ? '#1f2937' : '#ffffff',
                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                })
            } else {
                throw new Error('Failed to update')
            }
        } catch (error) {
            console.error('Error updating user:', error)
            Swal.fire({
                icon: 'error',
                title: 'Error!',
                text: 'Gagal memperbarui data user',
                background: theme === 'dark' ? '#1f2937' : '#ffffff',
                color: theme === 'dark' ? '#f3f4f6' : '#111827',
            })
        }
    }

    const getRoleIcon = (role: string) => {
        switch (role) {
            case 'admin':
                return <Crown className="w-4 h-4 text-yellow-500" />
            case 'head_of_division':
                return <Shield className="w-4 h-4 text-purple-500" />
            default:
                return <UserIcon className="w-4 h-4 text-blue-500" />
        }
    }

    const getRoleBadge = (role: string) => {
        const styles: Record<string, string> = {
            admin: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
            head_of_division: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
            staff: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        }
        const labels: Record<string, string> = {
            admin: 'Admin',
            head_of_division: 'Head of Division',
            staff: 'Staff',
        }
        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 ${styles[role] || styles.staff}`}>
                {getRoleIcon(role)}
                {labels[role] || 'Staff'}
            </span>
        )
    }

    const filteredUsers = users.filter((u) => {
        const matchesSearch =
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.email.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesRole = filterRole === 'all' || u.role === filterRole
        const matchesDivision =
            filterDivision === 'all' ||
            (filterDivision === 'unassigned' ? !u.division_id : u.division_id === filterDivision)
        return matchesSearch && matchesRole && matchesDivision
    })

    const unassignedCount = users.filter((u) => !u.division_id && u.role !== 'admin').length

    if (user?.role !== 'admin') {
        return null
    }

    return (
        <Sidebar>
            <div className="max-w-7xl mx-auto animate-fadeIn">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                        <Users className="w-8 h-8 text-indigo-500" />
                        User Management
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        Kelola user, role, dan assignment divisi
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500">Total Users</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white">{users.length}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500">Head of Division</p>
                        <p className="text-2xl font-bold text-purple-600">{users.filter((u) => u.role === 'head_of_division').length}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500">Staff</p>
                        <p className="text-2xl font-bold text-blue-600">{users.filter((u) => u.role === 'staff').length}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                        <p className="text-sm text-gray-500">Belum Ada Divisi</p>
                        <p className="text-2xl font-bold text-orange-500">{unassignedCount}</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex flex-col md:flex-row gap-4 mb-6">
                    <div className="relative flex-1">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari user..."
                            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                    </div>
                    <select
                        value={filterRole}
                        onChange={(e) => setFilterRole(e.target.value)}
                        className="px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl"
                    >
                        <option value="all">Semua Role</option>
                        <option value="admin">Admin</option>
                        <option value="head_of_division">Head of Division</option>
                        <option value="staff">Staff</option>
                    </select>
                    <select
                        value={filterDivision}
                        onChange={(e) => setFilterDivision(e.target.value)}
                        className="px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl"
                    >
                        <option value="all">Semua Divisi</option>
                        <option value="unassigned">Belum Ada Divisi</option>
                        {divisions.map((div) => (
                            <option key={div.id} value={div.id}>
                                {div.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Users Table */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center">
                            <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                        </div>
                    ) : filteredUsers.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            <Users className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p>Tidak ada user ditemukan</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50 dark:bg-gray-700/50">
                                    <tr>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400">User</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400">Role</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400">Divisi</th>
                                        <th className="text-left px-6 py-4 text-sm font-medium text-gray-500 dark:text-gray-400">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {filteredUsers.map((u) => (
                                        <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    {u.avatar_url ? (
                                                        <img src={u.avatar_url} alt={u.name} className="w-10 h-10 rounded-full" />
                                                    ) : (
                                                        <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-medium">
                                                            {u.name.charAt(0)}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-medium text-gray-900 dark:text-white">{u.name}</p>
                                                        <p className="text-sm text-gray-500">{u.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <select
                                                    value={u.role}
                                                    onChange={(e) => handleUpdateUser(u.id, { role: e.target.value })}
                                                    disabled={u.id === user?.id}
                                                    className="px-3 py-1.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm disabled:opacity-50"
                                                >
                                                    <option value="admin">Admin</option>
                                                    <option value="head_of_division">Head of Division</option>
                                                    <option value="staff">Staff</option>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4">
                                                <select
                                                    value={u.division_id || ''}
                                                    onChange={(e) => handleUpdateUser(u.id, { division_id: e.target.value || null })}
                                                    className="px-3 py-1.5 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
                                                >
                                                    <option value="">-- Pilih Divisi --</option>
                                                    {divisions.map((div) => (
                                                        <option key={div.id} value={div.id}>
                                                            {div.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-6 py-4">
                                                {!u.division_id && u.role !== 'admin' ? (
                                                    <span className="flex items-center gap-1 text-orange-500 text-sm">
                                                        <UserX className="w-4 h-4" />
                                                        Perlu assign divisi
                                                    </span>
                                                ) : (
                                                    <span className="flex items-center gap-1 text-green-500 text-sm">
                                                        <UserCheck className="w-4 h-4" />
                                                        OK
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </Sidebar>
    )
}
