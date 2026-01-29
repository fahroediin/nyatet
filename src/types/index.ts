// Database Types for Nyatet Application

export type UserRole = 'admin' | 'head_of_division' | 'staff'
export type AccessLevel = 'view' | 'write'
export type NotificationType = 'note_created' | 'note_updated' | 'note_deleted' | 'permission_granted'

export interface User {
    id: string
    email: string
    name: string
    avatar_url: string | null
    role: UserRole
    division_id: string | null
    created_at: string
}

export interface Division {
    id: string
    name: string
    description: string | null
    created_at: string
}

export interface Folder {
    id: string
    name: string
    description: string | null
    division_id: string
    created_by: string
    created_at: string
    // Joined data
    division?: Division
    creator?: User
}

export interface Project {
    id: string
    name: string
    folder_id: string
    created_at: string
    folder?: Folder
}

export interface Note {
    id: string
    title: string
    content: Record<string, unknown> // TipTap JSON content
    folder_id: string // Deprecated but kept for backward compatibility if needed, or mapped from project
    project_id: string | null
    created_by: string
    last_edited_by: string
    created_at: string
    updated_at: string
    // Joined data
    folder?: Folder
    project?: Project
    creator?: User
    editor?: User
}

export interface Permission {
    id: string
    user_id: string
    folder_id: string
    access_level: AccessLevel
    granted_by: string
    created_at: string
    // Joined data
    user?: User
    folder?: Folder
}

export interface Notification {
    id: string
    user_id: string
    note_id: string | null
    type: NotificationType
    message: string
    is_read: boolean
    created_at: string
    // Joined data
    note?: Note
}

// API Response types
export interface ApiResponse<T> {
    data?: T
    error?: string
}

// Form types
export interface CreateDivisionInput {
    name: string
    description?: string
}

export interface CreateFolderInput {
    name: string
    description?: string
    division_id: string
}

export interface CreateProjectInput {
    name: string
    folder_id: string
}

export interface CreateNoteInput {
    title: string
    content: Record<string, unknown>
    folder_id: string
    project_id: string
}

export interface UpdateNoteInput {
    title?: string
    content?: Record<string, unknown>
    project_id?: string
}

export interface GrantPermissionInput {
    user_id: string
    folder_id: string
    access_level: AccessLevel
}
