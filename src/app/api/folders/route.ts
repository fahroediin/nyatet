import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET all folders (with optional division filter)
export async function GET(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const divisionId = searchParams.get('division_id')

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
            .from('folders')
            .select(`
        *,
        division:divisions(*),
        creator:users!folders_created_by_fkey(id, name, avatar_url)
      `)
            .order('name')

        // Filter by division if provided, or by user's division for non-admins
        if (divisionId) {
            query = query.eq('division_id', divisionId)
        } else if (userProfile?.role !== 'admin' && userProfile?.division_id) {
            // Non-admin users only see folders from their division
            query = query.eq('division_id', userProfile.division_id)
        }

        const { data, error } = await query

        if (error) throw error

        // For staff, check permissions for each folder
        if (userProfile?.role === 'staff') {
            const { data: permissions } = await supabase
                .from('permissions')
                .select('folder_id, access_level')
                .eq('user_id', user.id)

            const permissionMap = new Map(
                permissions?.map(p => [p.folder_id, p.access_level]) || []
            )

            // Add access_level to each folder
            const foldersWithAccess = data?.map(folder => ({
                ...folder,
                access_level: permissionMap.get(folder.id) || null,
                has_access: permissionMap.has(folder.id)
            }))

            return NextResponse.json({ data: foldersWithAccess })
        }

        // Admin and Head of Division sees all folders with full access
        return NextResponse.json({
            data: data?.map(folder => ({
                ...folder,
                access_level: 'write',
                has_access: true
            }))
        })
    } catch (error) {
        console.error('Error fetching folders:', error)
        return NextResponse.json({ error: 'Failed to fetch folders' }, { status: 500 })
    }
}

// POST create new folder (Head of Division only)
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
            return NextResponse.json({ error: 'Only Admin or Head of Division can create folders' }, { status: 403 })
        }

        const body = await request.json()
        const { name, description, division_id } = body

        if (!name || !division_id) {
            return NextResponse.json({ error: 'Name and division_id are required' }, { status: 400 })
        }

        const { data, error } = await supabase
            .from('folders')
            .insert({
                name,
                description,
                division_id,
                created_by: user.id
            })
            .select(`
        *,
        division:divisions(*),
        creator:users!folders_created_by_fkey(id, name, avatar_url)
      `)
            .single()

        if (error) throw error

        return NextResponse.json({ data }, { status: 201 })
    } catch (error) {
        console.error('Error creating folder:', error)
        return NextResponse.json({ error: 'Failed to create folder' }, { status: 500 })
    }
}
