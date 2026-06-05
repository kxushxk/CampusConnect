-- Upvotes table
CREATE TABLE public.material_upvotes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  material_id uuid NOT NULL REFERENCES public.study_materials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (material_id, user_id)
);

ALTER TABLE public.material_upvotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view upvotes"
  ON public.material_upvotes FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create their own upvote"
  ON public.material_upvotes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own upvote"
  ON public.material_upvotes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Bookmarks table
CREATE TABLE public.material_bookmarks (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  material_id uuid NOT NULL REFERENCES public.study_materials(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (material_id, user_id)
);

ALTER TABLE public.material_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view bookmarks"
  ON public.material_bookmarks FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can create their own bookmark"
  ON public.material_bookmarks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmark"
  ON public.material_bookmarks FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX idx_material_upvotes_material ON public.material_upvotes(material_id);
CREATE INDEX idx_material_bookmarks_user ON public.material_bookmarks(user_id);