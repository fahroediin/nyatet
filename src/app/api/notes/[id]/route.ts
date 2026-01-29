import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

interface RouteParams {
    params: Promise<{ id: string }>
}

// GET single note by ID
export async function GET(request: Request, { params }: RouteParams) {
    try {
        const supabase = await createServerSupabaseClient()
        const { id } = await params

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { data, error } = await supabase
            .from('notes')
            .select(`
        *,
        folder:folders(*, division:divisions(*)),
        creator:users!notes_created_by_fkey(id, name, avatar_url),
        editor:users!notes_last_edited_by_fkey(id, name, avatar_url)
      `)
            .eq('id', id)
            .single()

        if (error) throw error

        if (!data) {
            return NextResponse.json({ error: 'Note not found' }, { status: 404 })
        }

        // Check access for staff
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
                .eq('folder_id', data.folder_id)
                .single()

            return NextResponse.json({
                data: {
                    ...data,
                    access_level: permission?.access_level || null,
                    can_edit: permission?.access_level === 'write'
                }
            })
        }

        return NextResponse.json({
            data: {
                ...data,
                access_level: 'write',
                can_edit: true
            }
        })
    } catch (error) {
        console.error('Error fetching note:', error)
        return NextResponse.json({ error: 'Failed to fetch note' }, { status: 500 })
    }
}

// PATCH update note
export async function PATCH(request: Request, { params }: RouteParams) {
    try {
        const supabase = await createServerSupabaseClient()
        const { id } = await params

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Get current note to check folder
        const { data: currentNote } = await supabase
            .from('notes')
            .select('folder_id, title')
            .eq('id', id)
            .single()

        if (!currentNote) {
            return NextResponse.json({ error: 'Note not found' }, { status: 404 })
        }

        // Check write access for staff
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
                .eq('folder_id', currentNote.folder_id)
                .single()

            if (!permission || permission.access_level !== 'write') {
                return NextResponse.json({ error: 'No write access' }, { status: 403 })
            }
        }

        const body = await request.json()
        const { title, content } = body

        const updateData: Record<string, unknown> = {
            last_edited_by: user.id,
            updated_at: new Date().toISOString()
        }

        if (title !== undefined) updateData.title = title
        if (content !== undefined) updateData.content = content

        const { data, error } = await supabase
            .from('notes')
            .update(updateData)
            .eq('id', id)
            .select(`
        *,
        folder:folders(*),
        creator:users!notes_created_by_fkey(id, name, avatar_url),
        editor:users!notes_last_edited_by_fkey(id, name, avatar_url)
      `)
            .single()

        if (error) throw error

        // Create notifications for users in the same division
        const { data: folder } = await supabase
            .from('folders')
            .select('division_id')
            .eq('id', currentNote.folder_id)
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
                    note_id: id,
                    type: 'note_updated',
                    message: `Note "${title || currentNote.title}" has been updated`,
                    is_read: false
                }))

                await supabase.from('notifications').insert(notifications)
            }
        }

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error updating note:', error)
        return NextResponse.json({ error: 'Failed to update note' }, { status: 500 })
    }
}

// DELETE note (Head of Division only)
export async function DELETE(request: Request, { params }: RouteParams) {
    try {
        const supabase = await createServerSupabaseClient()
        const { id } = await params

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check if user is Head of Division
        const { data: userProfile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single()

        if (userProfile?.role !== 'head_of_division') {
            return NextResponse.json({ error: 'Only Head of Division can delete notes' }, { status: 403 })
        }

        const { error } = await supabase
            .from('notes')
            .delete()
            .eq('id', id)

        if (error) throw error

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error deleting note:', error)
        return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 })
    }
}
