-- 1. Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  folder_id UUID NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for Projects
-- View: Admin, HoD, or Permission on Folder
CREATE POLICY "Projects are viewable by authorized users" ON projects FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'admin' OR 
      u.role = 'head_of_division' OR
      EXISTS (SELECT 1 FROM permissions p WHERE p.user_id = auth.uid() AND p.folder_id = projects.folder_id)
    )
  )
);

-- Create: Admin & HoD
CREATE POLICY "HOD and Admin can create projects" ON projects FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND (role = 'head_of_division' OR role = 'admin'))
);

-- Update: Admin & HoD
CREATE POLICY "HOD and Admin can update projects" ON projects FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND (role = 'head_of_division' OR role = 'admin'))
);

-- Delete: Admin & HoD
CREATE POLICY "HOD and Admin can delete projects" ON projects FOR DELETE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND (role = 'head_of_division' OR role = 'admin'))
);

-- 4. Add project_id to notes
ALTER TABLE notes ADD COLUMN IF NOT EXISTS project_id UUID REFERENCES projects(id) ON DELETE CASCADE;

-- 5. Data Migration
-- Create 'General' project for existing folders
INSERT INTO projects (name, folder_id)
SELECT 'General', id FROM folders;

-- Link existing notes to the new projects
UPDATE notes
SET project_id = p.id
FROM projects p
WHERE notes.folder_id = p.folder_id AND p.name = 'General';

-- 6. Update Notes RLS to check Project -> Folder permissions
-- Drop old policies
DROP POLICY IF EXISTS "Notes are viewable by authorized users" ON notes;
DROP POLICY IF EXISTS "Users can create notes with write access" ON notes;
DROP POLICY IF EXISTS "Users can update notes with write access" ON notes;

-- Create new policies relying on Project or Folder (we keep folder_id for now but logic should ideally use project)
-- View
CREATE POLICY "Notes are viewable by authorized users" ON notes FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'admin' OR 
      u.role = 'head_of_division' OR
      EXISTS (
          SELECT 1 FROM permissions p 
          JOIN projects proj ON proj.folder_id = p.folder_id
          WHERE p.user_id = auth.uid() AND proj.id = notes.project_id
      )
    )
  )
);

-- Create
CREATE POLICY "Users can create notes with write access" ON notes FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'admin' OR 
      u.role = 'head_of_division' OR
      EXISTS (
          SELECT 1 FROM permissions p 
          JOIN projects proj ON proj.folder_id = p.folder_id
          WHERE p.user_id = auth.uid() AND proj.id = project_id AND p.access_level = 'write'
      )
    )
  )
);

-- Update
CREATE POLICY "Users can update notes with write access" ON notes FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM users u WHERE u.id = auth.uid() AND (
      u.role = 'admin' OR 
      u.role = 'head_of_division' OR
      EXISTS (
          SELECT 1 FROM permissions p 
          JOIN projects proj ON proj.folder_id = p.folder_id
          WHERE p.user_id = auth.uid() AND proj.id = notes.project_id AND p.access_level = 'write'
      )
    )
  )
);
