CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('image','video')),
  name text NOT NULL,
  storage_path text NOT NULL,
  size_kb integer NOT NULL DEFAULT 0,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_assets_created_idx ON public.media_assets (created_at DESC);

CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  platforms text[] NOT NULL DEFAULT '{}',
  captions jsonb NOT NULL DEFAULT '{}'::jsonb,
  media_ids uuid[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','ready','published','failed')),
  scheduled_at timestamptz,
  author_id uuid,
  author_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX posts_scheduled_idx ON public.posts (scheduled_at);
CREATE INDEX posts_created_idx ON public.posts (created_at DESC);

CREATE TABLE public.social_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL UNIQUE CHECK (platform IN ('facebook','instagram','x','telegram')),
  display_name text NOT NULL DEFAULT '',
  handle text NOT NULL DEFAULT '',
  connection text NOT NULL DEFAULT 'not_connected' CHECK (connection IN ('not_connected','connected','expired')),
  notes text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('draft','schedule','media','failed','success','ready','delete','account')),
  text text NOT NULL,
  post_id uuid REFERENCES public.posts(id) ON DELETE SET NULL,
  actor_id uuid,
  actor_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX activity_log_created_idx ON public.activity_log (created_at DESC);
CREATE INDEX activity_log_post_idx ON public.activity_log (post_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets, public.posts, public.social_accounts, public.activity_log TO authenticated;
GRANT ALL ON public.media_assets, public.posts, public.social_accounts, public.activity_log TO service_role;

ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Team manages media" ON public.media_assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Team manages posts" ON public.posts FOR ALL TO authenticated USING (true) WITH CHECK (status <> 'published');
CREATE POLICY "Team reads accounts" ON public.social_accounts FOR SELECT TO authenticated USING (true);
CREATE POLICY "Team edits accounts" ON public.social_accounts FOR UPDATE TO authenticated USING (true) WITH CHECK (connection = 'not_connected');
CREATE POLICY "Team reads activity" ON public.activity_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "Team writes activity" ON public.activity_log FOR INSERT TO authenticated WITH CHECK (actor_id = (select auth.uid()));

INSERT INTO public.social_accounts (platform, display_name, handle) VALUES
 ('facebook','عربي 365','arabi365news'),
 ('instagram','عربي 365','@arabi365'),
 ('x','عربي 365 | عاجل','@arabi365'),
 ('telegram','قناة عربي 365','t.me/arabi365');

CREATE POLICY "Team uploads media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media');
CREATE POLICY "Team deletes media" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media');
CREATE POLICY "Team reads media objects" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media');