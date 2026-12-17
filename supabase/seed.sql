-- This file is executed by the local CLI only. The starter entitlement is part of the schema.
-- Use this sample package to exercise manual verification without a payment provider.
insert into public.packages (id,name,guest_limit,amount_minor,currency)
values ('local-gathering','Local verification package',120,1000,'USD')
on conflict (id) do nothing;
