-- Keep the audit snapshot in the units used for catalog entry and owner checkout.
create or replace function public.configure_package(package_key text,label text,limit_count integer,price_minor bigint,
  iso_currency text,enabled boolean,include_seating boolean,include_import boolean,expected_revision integer)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not private.is_admin() then raise exception 'access_denied'; end if;
  if package_key !~ '^[a-z0-9][a-z0-9-]{0,59}$' or length(trim(label)) not between 1 and 100
    or iso_currency not in ('USD','SOS','EUR','GBP','KES','AED')
    or price_minor not between 0 and 99999999999 or limit_count not between 1 and 100000
    or (package_key='starter' and (price_minor<>0 or not enabled))
    or (package_key<>'starter' and price_minor=0) then raise exception 'invalid_package'; end if;
  if expected_revision=0 then
    insert into public.packages(id,name,guest_limit,amount_minor,currency,active,seating,bulk_import)
      values(package_key,trim(label),limit_count,price_minor,iso_currency,enabled,include_seating,include_import);
  else
    update public.packages set name=trim(label),guest_limit=limit_count,amount_minor=price_minor,
      currency=iso_currency,active=enabled,seating=include_seating,bulk_import=include_import,revision=revision+1
      where id=package_key and revision=expected_revision;
    if not found then raise exception 'stale_package'; end if;
  end if;
  insert into private.admin_history(actor,action,subject)
    values(auth.uid(),'package_updated',trim(label)||' · '||package_key||' · v'||(expected_revision+1)
      ||' · '||iso_currency||' '||case when iso_currency='SOS' then price_minor::text
        else (price_minor/100.0)::numeric(14,2)::text end||' · '||limit_count);
end $$;
