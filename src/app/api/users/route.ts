import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET staff users (for permission management)
export async function GET(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()
        const { searchParams } = new URL(request.url)
        const divisionId = searchParams.get('division_id')

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        // Check user role
        const { data: userProfile } = await supabase
            .from('users')
            .select('role, division_id')
            .eq('id', user.id)
            .single()

        if (userProfile?.role !== 'head_of_division' && userProfile?.role !== 'admin') {
            return NextResponse.json({ error: 'Only Admin or Head of Division can view staff list' }, { status: 403 })
        }

        let query = supabase
            .from('users')
            .select('id, name, email, avatar_url, role, division_id')
            .eq('role', 'staff')
            .order('name')

        // Admin can see all staff, HoD sees only their division
        if (userProfile?.role === 'admin') {
            // If admin specifies a division, filter by it
            if (divisionId) {
                query = query.eq('division_id', divisionId)
            }
            // Otherwise return all staff
        } else {
            // Head of Division sees only their division's staff
            const targetDivision = divisionId || userProfile.division_id
            if (targetDivision) {
                query = query.eq('division_id', targetDivision)
            }
        }

        const { data, error } = await query

        if (error) throw error

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error fetching users:', error)
        return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
    }
}

// PATCH update user (e.g., assign to division)
export async function PATCH(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { user_id, division_id, role } = body

        // For now, users can only update their own profile
        // In production, you'd want admin-only access for role changes
        if (user_id !== user.id) {
            // Check if current user is head of division or admin
            const { data: currentUser } = await supabase
                .from('users')
                .select('role')
                .eq('id', user.id)
                .single()

            if (currentUser?.role !== 'head_of_division' && currentUser?.role !== 'admin') {
                return NextResponse.json({ error: 'Cannot update other users' }, { status: 403 })
            }
        }

        const updateData: Record<string, unknown> = {}
        if (division_id !== undefined) updateData.division_id = division_id
        if (role !== undefined) updateData.role = role

        const { data, error } = await supabase
            .from('users')
            .update(updateData)
            .eq('id', user_id)
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error updating user:', error)
        return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
    }
}
