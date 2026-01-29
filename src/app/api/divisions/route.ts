import { createServerSupabaseClient } from '@/lib/supabase-server'
import { NextResponse } from 'next/server'

// GET all divisions
export async function GET() {
    try {
        const supabase = await createServerSupabaseClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { data, error } = await supabase
            .from('divisions')
            .select('*')
            .order('name')

        if (error) throw error

        return NextResponse.json({ data })
    } catch (error) {
        console.error('Error fetching divisions:', error)
        return NextResponse.json({ error: 'Failed to fetch divisions' }, { status: 500 })
    }
}

// POST create new division (admin only - future implementation)
export async function POST(request: Request) {
    try {
        const supabase = await createServerSupabaseClient()

        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { name, description } = body

        if (!name) {
            return NextResponse.json({ error: 'Name is required' }, { status: 400 })
        }

        const { data, error } = await supabase
            .from('divisions')
            .insert({ name, description })
            .select()
            .single()

        if (error) throw error

        return NextResponse.json({ data }, { status: 201 })
    } catch (error) {
        console.error('Error creating division:', error)
        return NextResponse.json({ error: 'Failed to create division' }, { status: 500 })
    }
}
