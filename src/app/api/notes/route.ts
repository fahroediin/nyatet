import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET all notes (with optional folder or project filter)
export async function GET(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const folderId = searchParams.get('folder_id')
        const projectId = searchParams.get('project_id')

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Get user's profile to check division
        const { data: userProfile } = await supabase
            .from('users')
            .select('division_id, role')
            .eq('id', user.id)
            .single()

        let query = supabase
            .from('notes')
            .select(`
        *,
        folder:folders(*, division:divisions(*)),
        project:projects(*),
        creator:users!notes_created_by_fkey(id, name, avatar_url),
        editor:users!notes_last_edited_by_fkey(id, name, avatar_url)
      `)
            .order('updated_at', { ascending: false })

        if (projectId) {
            query = query.eq('project_id', projectId)
        } else if (folderId) {
            query = query.eq('folder_id', folderId)
        }

        const { data, error } = await query

        if (error) throw error

        // Filter notes by user's division for non-admin users
        let notes = data || []
        if (userProfile?.role !== 'admin' && userProfile?.division_id) {
            notes = notes.filter((note: { folder?: { division_id?: string } }) =>
                note.folder?.division_id === userProfile.division_id
            )
        }

        return NextResponse.json({ data: notes })
    } catch (error) {
        console.error('Error fetching notes:', error)
        return NextResponse.json({ error: 'Failed to fetch notes' }, { status: 500 })
    }
}

// POST create new note
export async function POST(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { title, content, folder_id, project_id } = body

        if (!title || (!folder_id && !project_id)) {
            return NextResponse.json({ error: 'Title and folder_id or project_id are required' }, { status: 400 })
        }

        let targetFolderId = folder_id

        // If project_id provided, fetch folder_id from project
        if (project_id) {
            const { data: project } = await supabase
                .from('projects')
                .select('folder_id')
                .eq('id', project_id)
                .single()
            if (project) {
                targetFolderId = project.folder_id
            }
        }

        // Check if user has write access to the folder (via project or direct)
        const { data: userProfile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single()

        if (userProfile?.role === 'staff') {
            const { data: permission } = await supabase
                .from('permissions')
                .select('access_level')
                .eq('user_id', user.id)
                .eq('folder_id', targetFolderId)
                .single()

            if (!permission || permission.access_level !== 'write') {
                // Also check if there is explicit project permission? 
                // Currently permission is at Folder level.
                return NextResponse.json({ error: 'No write access to this folder' }, { status: 403 })
            }
        }

        const { data, error } = await supabase
            .from('notes')
            .insert({
                title,
                content: content || { type: 'doc', content: [] },
                folder_id: targetFolderId,
                project_id,
                created_by: user.id,
                last_edited_by: user.id
            })
            .select(`
        *,
        folder:folders(*),
        project:projects(*),
        creator:users!notes_created_by_fkey(id, name, avatar_url)
      `)
            .single()

        if (error) throw error

        // Notification logic remains same (folder based)
        // Get folder info and create notifications for users in the same division
        const { data: folder } = await supabase
            .from('folders')
            .select('division_id')
            .eq('id', targetFolderId)
            .single()

        if (folder) {
            const { data: divisionUsers } = await supabase
                .from('users')
                .select('id')
                .eq('division_id', folder.division_id)
                .neq('id', user.id)

            if (divisionUsers && divisionUsers.length > 0) {
                const notifications = divisionUsers.map(u => ({
                    user_id: u.id,
                    note_id: data.id,
                    type: 'note_created',
                    message: `New note "${title}" has been created`,
                    is_read: false
                }))

                await supabase.from('notifications').insert(notifications)
            }
        }

        return NextResponse.json({ data }, { status: 201 })
    } catch (error) {
        console.error('Error creating note:', error)
        return NextResponse.json({ error: 'Failed to create note' }, { status: 500 })
    }
}
