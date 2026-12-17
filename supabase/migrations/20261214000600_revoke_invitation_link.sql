create function public.revoke_invitation_link(e uuid,g uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform private.lock_guest(e,g);
 update private.guest_keys set invitation_hash=extensions.gen_random_bytes(32),pass_hash=extensions.gen_random_bytes(32) where guest_id=g;
 if found then insert into public.activity(event_id,actor_id,action) values(e,auth.uid(),'link_revoked');end if;
end $$;
revoke all on function public.revoke_invitation_link(uuid,uuid) from public,anon,authenticated;
grant execute on function public.revoke_invitation_link(uuid,uuid) to authenticated;
