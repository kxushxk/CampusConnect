-- Study materials table
CREATE TABLE public.study_materials (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  department TEXT NOT NULL,
  year_of_study TEXT NOT NULL,
  material_type TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT,
  download_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT study_materials_user_id_profiles_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

ALTER TABLE public.study_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view materials"
  ON public.study_materials FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Users can create their own materials"
  ON public.study_materials FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own materials"
  ON public.study_materials FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own materials"
  ON public.study_materials FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_study_materials_updated_at
  BEFORE UPDATE ON public.study_materials
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_study_materials_department ON public.study_materials(department);
CREATE INDEX idx_study_materials_subject ON public.study_materials(subject);
CREATE INDEX idx_study_materials_year ON public.study_materials(year_of_study);
CREATE INDEX idx_study_materials_type ON public.study_materials(material_type);

-- Atomic download counter (anyone authenticated can call)
CREATE OR REPLACE FUNCTION public.increment_material_downloads(material_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.study_materials
  SET download_count = download_count + 1
  WHERE id = material_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_material_downloads(UUID) TO authenticated;

-- Storage bucket for material files
INSERT INTO storage.buckets (id, name, public)
VALUES ('study-materials', 'study-materials', true);

CREATE POLICY "Anyone authenticated can read study materials"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'study-materials');

CREATE POLICY "Users can upload to their own folder in study-materials"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own files in study-materials"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own files in study-materials"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'study-materials' AND auth.uid()::text = (storage.foldername(name))[1]);