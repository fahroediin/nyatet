import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET permissions for a folder
export async function GET(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const folderId = searchParams.get('folder_id')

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

        if (userProfile?.role !== 'head_of_division' && userProfile?.role !== 'admin') {
            return NextResponse.json({ error: 'Only Admin or Head of Division can view permissions' }, { status: 403 })
        }

        let query = supabase
            .from('permissions')
            .select(`
        *,
        user:users!permissions_user_id_fkey(id, name, email, avatar_url),
        folder:folders(id, name)
      `)

        if (folderId) {
            query = query.eq('folder_id', folderId)
        }

        const { data, error } = await query

        if (error) throw error

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error fetching permissions:', error)
        return NextResponse.json({ error: 'Failed to fetch permissions' }, { status: 500 })
    }
}

// POST grant permission (Head of Division only)
export async function POST(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check if user is Head of Division
        const { data: userProfile } = await supabase
            .from('users')
            .select('role, division_id')
            .eq('id', user.id)
            .single()

        if (userProfile?.role !== 'head_of_division' && userProfile?.role !== 'admin') {
            return NextResponse.json({ error: 'Only Admin or Head of Division can grant permissions' }, { status: 403 })
        }

        const body = await request.json()
        const { user_id, folder_id, access_level } = body

        if (!user_id || !folder_id || !access_level) {
            return NextResponse.json({ error: 'user_id, folder_id, and access_level are required' }, { status: 400 })
        }

        if (!['view', 'write'].includes(access_level)) {
            return NextResponse.json({ error: 'access_level must be "view" or "write"' }, { status: 400 })
        }

        // Check if permission already exists
        const { data: existingPermission } = await supabase
            .from('permissions')
            .select('id')
            .eq('user_id', user_id)
            .eq('folder_id', folder_id)
            .single()

        let data
        if (existingPermission) {
            // Update existing permission
            const { data: updated, error } = await supabase
                .from('permissions')
                .update({ access_level })
                .eq('id', existingPermission.id)
                .select(`
          *,
          user:users!permissions_user_id_fkey(id, name, email, avatar_url),
          folder:folders(id, name)
        `)
                .single()

            if (error) throw error
            data = updated
        } else {
            // Create new permission
            const { data: created, error } = await supabase
                .from('permissions')
                .insert({
                    user_id,
                    folder_id,
                    access_level,
                    granted_by: user.id
                })
                .select(`
          *,
          user:users!permissions_user_id_fkey(id, name, email, avatar_url),
          folder:folders(id, name)
        `)
                .single()

            if (error) throw error
            data = created

            // Create notification for the user
            const { data: folder } = await supabase
                .from('folders')
                .select('name')
                .eq('id', folder_id)
                .single()

            await supabase.from('notifications').insert({
                user_id,
                type: 'permission_granted',
                message: `You have been granted ${access_level} access to folder "${folder?.name}"`,
                is_read: false
            })
        }

        return NextResponse.json({ data }, { status: 201 })
    } catch (error: unknown) {
        console.error('Error granting permission:', error)
        // Return more detailed error info
        if (error && typeof error === 'object' && 'message' in error) {
            return NextResponse.json({ error: (error as { message: string }).message }, { status: 500 })
        }
        return NextResponse.json({ error: 'Failed to grant permission' }, { status: 500 })
    }
}

// DELETE revoke permission
export async function DELETE(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const permissionId = searchParams.get('id')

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

        if (userProfile?.role !== 'head_of_division' && userProfile?.role !== 'admin') {
            return NextResponse.json({ error: 'Only Admin or Head of Division can revoke permissions' }, { status: 403 })
        }

        if (!permissionId) {
            return NextResponse.json({ error: 'Permission ID is required' }, { status: 400 })
        }

        const { error } = await supabase
            .from('permissions')
            .delete()
            .eq('id', permissionId)

        if (error) throw error

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('Error revoking permission:', error)
        return NextResponse.json({ error: 'Failed to revoke permission' }, { status: 500 })
    }
}
