ALTER TABLE public.profiles ADD COLUMN registration_number TEXT;
CREATE UNIQUE INDEX profiles_registration_number_key ON public.profiles (registration_number) WHERE registration_number IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, registration_number)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.email, ''),
    NULLIF(NEW.raw_user_meta_data ->> 'registration_number', '')
  );
  RETURN NEW;
END;
$function$;