-- Nyatet Database Schema for Supabase
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'head_of_division', 'staff')),
  division_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Divisions table
CREATE TABLE divisions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add foreign key for users.division_id
ALTER TABLE users ADD CONSTRAINT users_division_id_fkey 
  FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE SET NULL;

-- Folders table
CREATE TABLE folders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  division_id UUID NOT NULL REFERENCES divisions(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Notes table
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{"type": "doc", "content": []}',
  folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_edited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Permissions table
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  access_level TEXT NOT NULL CHECK (access_level IN ('view', 'write')),
  granted_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, folder_id)
);

-- Notifications table
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_id UUID REFERENCES notes(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('note_created', 'note_updated', 'note_deleted', 'permission_granted')),
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_users_division ON users(division_id);
CREATE INDEX idx_folders_division ON folders(division_id);
CREATE INDEX idx_folders_created_by ON folders(created_by);
CREATE INDEX idx_notes_folder ON notes(folder_id);
CREATE INDEX idx_notes_created_by ON notes(created_by);
CREATE INDEX idx_notes_updated ON notes(updated_at DESC);
CREATE INDEX idx_permissions_user ON permissions(user_id);
CREATE INDEX idx_permissions_folder ON permissions(folder_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, is_read);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users: Everyone can read, only owner can update
CREATE POLICY "Users are viewable by everyone" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON users FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON users FOR INSERT WITH CHECK (auth.uid() = id);

-- Divisions: Everyone can read
CREATE POLICY "Divisions are viewable by everyone" ON divisions FOR SELECT USING (true);
CREATE POLICY "Anyone can create divisions" ON divisions FOR INSERT WITH CHECK (true);

-- Folders: Everyone can read, Head of Division can create in their division
CREATE POLICY "Folders are viewable by everyone" ON folders FOR SELECT USING (true);
CREATE POLICY "HOD can create folders" ON folders FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);
CREATE POLICY "HOD can update folders" ON folders FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);
CREATE POLICY "HOD can delete folders" ON folders FOR DELETE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);

-- Notes: Read if user has access, write if has write permission or is HOD
CREATE POLICY "Notes are viewable by authorized users" ON notes FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'head_of_division' OR
      EXISTS (SELECT 1 FROM permissions p WHERE p.user_id = auth.uid() AND p.folder_id = notes.folder_id)
    )
  )
);
CREATE POLICY "Users can create notes with write access" ON notes FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'head_of_division' OR
      EXISTS (SELECT 1 FROM permissions p WHERE p.user_id = auth.uid() AND p.folder_id = folder_id AND p.access_level = 'write')
    )
  )
);
CREATE POLICY "Users can update notes with write access" ON notes FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'head_of_division' OR
      EXISTS (SELECT 1 FROM permissions p WHERE p.user_id = auth.uid() AND p.folder_id = notes.folder_id AND p.access_level = 'write')
    )
  )
);
CREATE POLICY "HOD can delete notes" ON notes FOR DELETE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);

-- Permissions: HOD can manage
CREATE POLICY "HOD can view permissions" ON permissions FOR SELECT USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);
CREATE POLICY "HOD can create permissions" ON permissions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);
CREATE POLICY "HOD can update permissions" ON permissions FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);
CREATE POLICY "HOD can delete permissions" ON permissions FOR DELETE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'head_of_division')
);

-- Notifications: Users can only see their own
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Anyone can create notifications" ON notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (user_id = auth.uid());

-- Enable Realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- Insert sample division (optional - for testing)
INSERT INTO divisions (name, description) VALUES 
  ('IT Division', 'Information Technology Division'),
  ('HR Division', 'Human Resources Division'),
  ('Finance Division', 'Finance and Accounting Division');
