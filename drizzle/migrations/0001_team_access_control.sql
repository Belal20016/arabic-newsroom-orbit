CREATE TABLE public.team_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin','editor')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_team_member() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_members WHERE user_id = auth.uid())
$$;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.team_members WHERE user_id = auth.uid() AND role = 'admin')
$$;
REVOKE EXECUTE ON FUNCTION public.is_team_member() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_team_member() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

CREATE POLICY "Members read own row, admins all" ON public.team_members FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));
CREATE POLICY "Admins add members" ON public.team_members FOR INSERT TO authenticated WITH CHECK ((select public.is_admin()));
CREATE POLICY "Admins edit members" ON public.team_members FOR UPDATE TO authenticated USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()));
CREATE POLICY "Admins remove members" ON public.team_members FOR DELETE TO authenticated USING ((select public.is_admin()));

INSERT INTO public.team_members (user_id, role)
SELECT id, 'admin' FROM auth.users WHERE lower(email) = 'yznm4928@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.team_members WHERE role = 'admin') THEN
    RAISE EXCEPTION 'Admin account yznm4928@gmail.com not found';
  END IF;
END $$;

-- server-side identity
CREATE OR REPLACE FUNCTION public.current_user_display_name() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(NULLIF(raw_user_meta_data->>'full_name',''), NULLIF(raw_user_meta_data->>'name',''), email, 'مستخدم')
  FROM auth.users WHERE id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.current_user_display_name() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_user_display_name() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.stamp_post_author() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      NEW.author_id := auth.uid();
      NEW.author_name := COALESCE(public.current_user_display_name(), '');
    END IF;
  ELSE
    NEW.author_id := OLD.author_id;
    NEW.author_name := OLD.author_name;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER posts_stamp_author BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION public.stamp_post_author();

CREATE OR REPLACE FUNCTION public.stamp_media_uploader() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN NEW.uploaded_by := auth.uid(); END IF;
  ELSE
    NEW.uploaded_by := OLD.uploaded_by;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER media_stamp_uploader BEFORE INSERT OR UPDATE ON public.media_assets FOR EACH ROW EXECUTE FUNCTION public.stamp_media_uploader();

CREATE OR REPLACE FUNCTION public.stamp_activity_actor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.actor_id := auth.uid();
    NEW.actor_name := COALESCE(public.current_user_display_name(), '');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER activity_stamp_actor BEFORE INSERT ON public.activity_log FOR EACH ROW EXECUTE FUNCTION public.stamp_activity_actor();
REVOKE EXECUTE ON FUNCTION public.stamp_post_author() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.stamp_media_uploader() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.stamp_activity_actor() FROM public, anon, authenticated;

-- posts
DROP POLICY IF EXISTS "Team manages posts" ON public.posts;
CREATE POLICY "Members read posts" ON public.posts FOR SELECT TO authenticated USING ((select public.is_team_member()));
CREATE POLICY "Members create posts" ON public.posts FOR INSERT TO authenticated WITH CHECK ((select public.is_team_member()) AND status <> 'published');
CREATE POLICY "Members edit posts" ON public.posts FOR UPDATE TO authenticated USING ((select public.is_team_member())) WITH CHECK ((select public.is_team_member()) AND status <> 'published');
CREATE POLICY "Admins or author delete posts" ON public.posts FOR DELETE TO authenticated
  USING ((select public.is_admin()) OR ((select public.is_team_member()) AND author_id = (select auth.uid())));
CREATE INDEX IF NOT EXISTS posts_author_id_idx ON public.posts (author_id);

-- media_assets
DROP POLICY IF EXISTS "Team manages media" ON public.media_assets;
CREATE POLICY "Members read media" ON public.media_assets FOR SELECT TO authenticated USING ((select public.is_team_member()));
CREATE POLICY "Members add media" ON public.media_assets FOR INSERT TO authenticated WITH CHECK ((select public.is_team_member()));
CREATE POLICY "Members edit media" ON public.media_assets FOR UPDATE TO authenticated USING ((select public.is_team_member())) WITH CHECK ((select public.is_team_member()));
CREATE POLICY "Admins or uploader delete media" ON public.media_assets FOR DELETE TO authenticated
  USING ((select public.is_admin()) OR ((select public.is_team_member()) AND uploaded_by = (select auth.uid())));
CREATE INDEX IF NOT EXISTS media_assets_uploaded_by_idx ON public.media_assets (uploaded_by);

-- social_accounts
DROP POLICY IF EXISTS "Team edits accounts" ON public.social_accounts;
DROP POLICY IF EXISTS "Team reads accounts" ON public.social_accounts;
CREATE POLICY "Members read accounts" ON public.social_accounts FOR SELECT TO authenticated USING ((select public.is_team_member()));
CREATE POLICY "Admins edit accounts" ON public.social_accounts FOR UPDATE TO authenticated
  USING ((select public.is_admin())) WITH CHECK ((select public.is_admin()) AND connection = 'not_connected');

-- activity_log
DROP POLICY IF EXISTS "Team reads activity" ON public.activity_log;
DROP POLICY IF EXISTS "Team writes activity" ON public.activity_log;
CREATE POLICY "Members read activity" ON public.activity_log FOR SELECT TO authenticated USING ((select public.is_team_member()));
CREATE POLICY "Members write activity" ON public.activity_log FOR INSERT TO authenticated
  WITH CHECK ((select public.is_team_member()) AND actor_id = (select auth.uid()));

-- storage
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
           AND (qual ILIKE '%media%' OR with_check ILIKE '%media%') LOOP
    EXECUTE format('DROP POLICY %I ON storage.objects', p.policyname);
  END LOOP;
END $$;
CREATE POLICY "Members read media files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media' AND (select public.is_team_member()));
CREATE POLICY "Members upload media files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'media' AND (select public.is_team_member()));
CREATE POLICY "Admins or owner delete media files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'media' AND ((select public.is_admin()) OR ((select public.is_team_member()) AND owner_id = (select auth.uid())::text)));