-- Run this script in Supabase SQL Editor after the profiles and is_admin() setup.
-- It is safe to run again and replaces the recursive chat-member policies.

BEGIN;

CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL DEFAULT 'warga_admin'
    CHECK (type IN ('warga_admin', 'penjual_admin', 'warga_penjual')),
  subject TEXT,
  last_message TEXT,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS created_by UUID
  REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.conversations
  ALTER COLUMN created_by SET DEFAULT auth.uid();

CREATE TABLE IF NOT EXISTS public.conversation_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL
    REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL
    REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  attachment_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id
  ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at
  ON public.messages(created_at);
CREATE INDEX IF NOT EXISTS idx_conversation_members_user_id
  ON public.conversation_members(user_id);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view conversations" ON public.conversations;
DROP POLICY IF EXISTS "Authenticated create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users create own chat conversations" ON public.conversations;
DROP POLICY IF EXISTS "Members update conversations" ON public.conversations;
DROP POLICY IF EXISTS "Members view conversation_members" ON public.conversation_members;
DROP POLICY IF EXISTS "Authenticated insert conversation_members" ON public.conversation_members;
DROP POLICY IF EXISTS "Members view messages" ON public.messages;
DROP POLICY IF EXISTS "Members send messages" ON public.messages;

CREATE POLICY "Chat participants view conversations"
  ON public.conversations FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = conversations.id
        AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Users create own chat conversations"
  ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (
    (created_by = auth.uid() AND type = 'warga_admin')
    OR public.is_admin()
  );

CREATE POLICY "Chat participants update conversations"
  ON public.conversations FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = conversations.id
        AND cm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = conversations.id
        AND cm.user_id = auth.uid()
    )
  );

-- This policy only checks the row owner/admin and never queries this table again.
CREATE POLICY "Users and admins view chat memberships"
  ON public.conversation_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users join conversations they created"
  ON public.conversation_members FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      user_id = auth.uid()
      AND EXISTS (
        SELECT 1
        FROM public.conversations c
        WHERE c.id = conversation_id
          AND c.created_by = auth.uid()
      )
    )
  );

CREATE POLICY "Chat participants view messages"
  ON public.messages FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.conversation_members cm
      WHERE cm.conversation_id = messages.conversation_id
        AND cm.user_id = auth.uid()
    )
  );

CREATE POLICY "Participants send own messages"
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.conversation_members cm
        WHERE cm.conversation_id = messages.conversation_id
          AND cm.user_id = auth.uid()
      )
    )
  );

GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT SELECT, INSERT ON public.conversation_members TO authenticated;
GRANT SELECT, INSERT ON public.messages TO authenticated;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

COMMIT;
