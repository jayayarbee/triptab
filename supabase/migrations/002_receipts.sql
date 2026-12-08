insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('triptab-receipts', 'triptab-receipts', false, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "TripTab receipt owner reads"
on storage.objects for select to authenticated
using (bucket_id = 'triptab-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "TripTab receipt owner uploads"
on storage.objects for insert to authenticated
with check (bucket_id = 'triptab-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "TripTab receipt owner deletes"
on storage.objects for delete to authenticated
using (bucket_id = 'triptab-receipts' and (storage.foldername(name))[1] = (select auth.uid())::text);
