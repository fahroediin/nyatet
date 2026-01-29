'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
    Building2,
    FolderOpen,
    FileText,
    Clock,
    Users,
    ArrowRight,
    Calendar,
    Crown,
    Shield,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import type { Note, Folder, Division } from '@/types'

interface DashboardStats {
    totalDivisions: number
    totalFolders: number
    totalNotes: number
    recentNotes: Note[]
}

export default function DashboardPage() {
    const { user } = useAuth()
    const [stats, setStats] = useState<DashboardStats>({
        totalDivisions: 0,
        totalFolders: 0,
        totalNotes: 0,
        recentNotes: [],
    })
    const [loading, setLoading] = useState(true)

    const isAdmin = user?.role === 'admin'

    useEffect(() => {
        fetchDashboardData()
    }, [])

    const fetchDashboardData = async () => {
        try {
            const [divisionsRes, foldersRes, notesRes] = await Promise.all([
                fetch('/api/divisions'),
                fetch('/api/folders'),
                fetch('/api/notes'),
            ])

            const divisionsData = await divisionsRes.json()
            const foldersData = await foldersRes.json()
            const notesData = await notesRes.json()

            setStats({
                totalDivisions: divisionsData.data?.length || 0,
                totalFolders: foldersData.data?.length || 0,
                totalNotes: notesData.data?.length || 0,
                recentNotes: (notesData.data || []).slice(0, 5),
            })
        } catch (error) {
            console.error('Error fetching dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }

    const getGreeting = () => {
        const hour = new Date().getHours()
        if (hour < 12) return 'Selamat Pagi'
        if (hour < 17) return 'Selamat Siang'
        return 'Selamat Malam'
    }

    const getRoleLabel = () => {
        switch (user?.role) {
            case 'admin': return 'Admin'
            case 'head_of_division': return 'Head of Division'
            default: return 'Staff'
        }
    }

    const getRoleDescription = () => {
        switch (user?.role) {
            case 'admin':
                return 'Anda dapat mengelola semua user, divisi, dan pengaturan sistem.'
            case 'head_of_division':
                return 'Anda dapat membuat folder, mengelola izin akses, dan menghapus catatan.'
            default:
                return 'Anda dapat melihat dan mengedit catatan sesuai izin yang diberikan.'
        }
    }

    // Filter stat cards based on role
    const statCards = isAdmin
        ? [
            {
                title: 'Divisi',
                value: stats.totalDivisions,
                icon: Building2,
                color: 'from-blue-500 to-cyan-500',
                href: '/divisions',
            },
            {
                title: 'Folder',
                value: stats.totalFolders,
                icon: FolderOpen,
                color: 'from-purple-500 to-pink-500',
                href: '/divisions',
            },
            {
                title: 'Catatan',
                value: stats.totalNotes,
                icon: FileText,
                color: 'from-orange-500 to-red-500',
                href: '/divisions',
            },
        ]
        : user?.role === 'head_of_division'
            ? [
                {
                    title: 'Folder',
                    value: stats.totalFolders,
                    icon: FolderOpen,
                    color: 'from-purple-500 to-pink-500',
                    href: '/divisions',
                },
                {
                    title: 'Catatan',
                    value: stats.totalNotes,
                    icon: FileText,
                    color: 'from-orange-500 to-red-500',
                    href: '/divisions',
                },
            ]
            : [] // Staff: no stat cards, just recent notes

    return (
        <Sidebar>
            <div className="max-w-7xl mx-auto animate-fadeIn">
                {/* Welcome Section */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-2">
                        <div className="text-4xl">
                            {new Date().getHours() < 12 ? '🌅' : new Date().getHours() < 17 ? '☀️' : '🌙'}
                        </div>
                        <div>
                            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                                {getGreeting()}, {user?.name?.split(' ')[0] || 'User'}!
                            </h1>
                            <p className="text-gray-500 dark:text-gray-400">
                                {getRoleDescription()}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Stats Grid - Only show for admin and head_of_division */}
                {statCards.length > 0 && (
                    <div className={`grid grid-cols-1 ${isAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6 mb-8`}>
                        {statCards.map((stat) => (
                            <Link
                                key={stat.title}
                                href={stat.href}
                                className="group bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-200 dark:border-gray-700 hover:border-transparent transition-all duration-300 card-hover"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div
                                        className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg`}
                                    >
                                        <stat.icon className="w-6 h-6 text-white" />
                                    </div>
                                    <ArrowRight className="w-5 h-5 text-gray-400 group-hover:translate-x-1 transition-transform" />
                                </div>
                                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
                                    {loading ? (
                                        <span className="inline-block w-12 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                                    ) : (
                                        stat.value
                                    )}
                                </p>
                                <p className="text-gray-500 dark:text-gray-400">{stat.title}</p>
                            </Link>
                        ))}
                    </div>
                )}

                {/* Main Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Recent Notes */}
                    <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                                    <Clock className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                    <h2 className="font-semibold text-gray-900 dark:text-white">
                                        Catatan Terbaru
                                    </h2>
                                    <p className="text-sm text-gray-500">Update terakhir dari divisi Anda</p>
                                </div>
                            </div>
                        </div>
                        <div className="divide-y divide-gray-200 dark:divide-gray-700">
                            {loading ? (
                                <div className="p-6 space-y-4">
                                    {[1, 2, 3].map((i) => (
                                        <div key={i} className="flex items-center gap-4 animate-pulse">
                                            <div className="w-10 h-10 rounded-lg bg-gray-200 dark:bg-gray-700" />
                                            <div className="flex-1">
                                                <div className="h-4 w-48 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                                                <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : stats.recentNotes.length === 0 ? (
                                <div className="p-12 text-center">
                                    <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                                    <p className="text-gray-500">Belum ada catatan</p>
                                    <Link
                                        href="/divisions"
                                        className="inline-flex items-center gap-2 mt-4 text-indigo-500 hover:text-indigo-600"
                                    >
                                        Buat catatan pertama <ArrowRight className="w-4 h-4" />
                                    </Link>
                                </div>
                            ) : (
                                stats.recentNotes.map((note) => (
                                    <Link
                                        key={note.id}
                                        href={`/note/${note.id}`}
                                        className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 flex items-center justify-center">
                                            <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="font-medium text-gray-900 dark:text-white truncate">
                                                {note.title}
                                            </h3>
                                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                                <span>{(note.folder as Folder)?.name || 'Folder'}</span>
                                                <span>•</span>
                                                <span>
                                                    {formatDistanceToNow(new Date(note.updated_at), {
                                                        addSuffix: true,
                                                        locale: idLocale,
                                                    })}
                                                </span>
                                            </div>
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-gray-400" />
                                    </Link>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="space-y-6">
                        {/* Role Info */}
                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-6 text-white">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                                    {user?.role === 'admin' ? (
                                        <Crown className="w-6 h-6" />
                                    ) : user?.role === 'head_of_division' ? (
                                        <Shield className="w-6 h-6" />
                                    ) : (
                                        <Users className="w-6 h-6" />
                                    )}
                                </div>
                                <div>
                                    <p className="text-indigo-100 text-sm">Role Anda</p>
                                    <h3 className="font-bold text-lg">{getRoleLabel()}</h3>
                                </div>
                            </div>
                            <p className="text-indigo-100 text-sm">
                                {getRoleDescription()}
                            </p>
                        </div>

                        {/* Quick Actions Card */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                            <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                                Aksi Cepat
                            </h3>
                            <div className="space-y-3">
                                <Link
                                    href="/divisions"
                                    className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                >
                                    <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                                        <FolderOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                    </div>
                                    <span className="font-medium text-gray-900 dark:text-white">
                                        Lihat Folder
                                    </span>
                                </Link>
                                {isAdmin && (
                                    <Link
                                        href="/admin"
                                        className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                    >
                                        <div className="w-10 h-10 rounded-lg bg-yellow-100 dark:bg-yellow-900/50 flex items-center justify-center">
                                            <Users className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                                        </div>
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            Kelola User
                                        </span>
                                    </Link>
                                )}
                            </div>
                        </div>

                        {/* Today's Date */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center">
                                    <Calendar className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">Hari Ini</p>
                                    <p className="font-semibold text-gray-900 dark:text-white">
                                        {new Date().toLocaleDateString('id-ID', {
                                            weekday: 'long',
                                            year: 'numeric',
                                            month: 'long',
                                            day: 'numeric',
                                        })}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </Sidebar>
    )
}
