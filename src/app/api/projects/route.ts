import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET projects for a folder
export async function GET(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const folderId = searchParams.get('folder_id')

        if (!folderId) {
            return NextResponse.json({ error: 'Folder ID is required' }, { status: 400 })
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check view access to folder
        const { data: hasAccess } = await supabase
            .from('folders')
            .select(`
                id,
                division_id
            `)
            .eq('id', folderId)
            .single()

        if (!hasAccess) {
            return NextResponse.json({ error: 'Folder not found or access denied' }, { status: 404 })
        }

        // Fetch projects
        const { data, error } = await supabase
            .from('projects')
            .select('*')
            .eq('folder_id', folderId)
            .order('created_at', { ascending: false })

        if (error) throw error

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error fetching projects:', error)
        return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 })
    }
}

// POST create project
export async function POST(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { name, folder_id } = await request.json()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check if user is Head of Division or Admin
        const { data: userProfile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single()

        if (userProfile?.role !== 'head_of_division' && userProfile?.role !== 'admin') {
            return NextResponse.json({ error: 'Only Head of Division or Admin can create projects' }, { status: 403 })
        }

        const { data, error } = await supabase
            .from('projects')
            .insert({
                name,
                folder_id,
            })
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({ data }, { status: 201 })
    } catch (error) {
        console.error('Error creating project:', error)
        return NextResponse.json({ error: 'Failed to create project' }, { status: 500 })
    }
}
