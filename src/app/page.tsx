'use client'

import { useAuth } from '@/contexts/AuthContext'
import { FileText, Users, Shield, Bell, Sparkles } from 'lucide-react'

export default function LoginPage() {
  const { signInWithGoogle, loading } = useAuth()

  const features = [
    {
      icon: FileText,
      title: 'Rich Text Editor',
      description: 'Editor lengkap seperti Word dengan headings, lists, tables, dan formatting.',
    },
    {
      icon: Users,
      title: 'Kolaborasi Tim',
      description: 'Bekerja bersama dalam satu division dengan folder yang terorganisir.',
    },
    {
      icon: Shield,
      title: 'Kontrol Akses',
      description: 'Atur izin view atau write untuk setiap staff di folder Anda.',
    },
    {
      icon: Bell,
      title: 'Notifikasi Real-time',
      description: 'Dapatkan update instan saat ada perubahan dokumen di divisi Anda.',
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-indigo-500/20 to-transparent rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-purple-500/20 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col lg:flex-row">
        {/* Left side - Branding */}
        <div className="flex-1 flex flex-col justify-center px-8 lg:px-16 py-12 lg:py-0">
          <div className="max-w-lg">
            {/* Logo */}
            <div className="flex items-center gap-4 mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-2xl shadow-indigo-500/30">
                <FileText className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-white">Nyatet</h1>
                <p className="text-indigo-300">Collaborative Notes Platform</p>
              </div>
            </div>

            {/* Tagline */}
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6 leading-tight">
              Catat, Kolaborasi, dan{' '}
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Bagikan dengan Tim
              </span>
            </h2>

            <p className="text-lg text-gray-300 mb-12">
              Platform dokumentasi kolaboratif untuk tim dengan kontrol akses yang fleksibel.
              Kelola catatan divisi Anda dengan mudah dan aman.
            </p>

            {/* Features grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {features.map((feature) => (
                <div
                  key={feature.title}
                  className="p-4 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10 hover:bg-white/10 transition-all duration-300"
                >
                  <feature.icon className="w-8 h-8 text-indigo-400 mb-3" />
                  <h3 className="font-semibold text-white mb-1">{feature.title}</h3>
                  <p className="text-sm text-gray-400">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right side - Login */}
        <div className="flex-1 flex items-center justify-center px-8 py-12 lg:py-0">
          <div className="w-full max-w-md">
            <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Selamat Datang</h3>
                <p className="text-gray-300">Masuk untuk mulai mencatat</p>
              </div>

              <button
                onClick={signInWithGoogle}
                disabled={loading}
                className="w-full py-4 px-6 bg-white rounded-xl text-gray-900 font-semibold flex items-center justify-center gap-3 hover:bg-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    style={{ fill: '#4285F4' }}
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    style={{ fill: '#34A853' }}
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    style={{ fill: '#FBBC05' }}
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    style={{ fill: '#EA4335' }}
                  />
                </svg>
                {loading ? 'Memuat...' : 'Masuk dengan Google'}
              </button>

              <p className="text-center text-gray-400 text-sm mt-6">
                Dengan masuk, Anda menyetujui ketentuan layanan kami
              </p>
            </div>

            {/* Trust badges */}
            <div className="flex items-center justify-center gap-6 mt-8 text-gray-400">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span className="text-sm">Aman & Terenkripsi</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span className="text-sm">Tim Kolaboratif</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
