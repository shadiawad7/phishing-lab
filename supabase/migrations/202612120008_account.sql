create function public.learning_delete_account() returns boolean
language sql security definer set search_path = ''
as $$
  with deleted as (
    delete from auth.users where id = (select auth.uid()) returning id
  )
  select exists (select 1 from deleted)
$$;

revoke all on function public.learning_delete_account() from public, anon, authenticated;
grant execute on function public.learning_delete_account() to authenticated;
