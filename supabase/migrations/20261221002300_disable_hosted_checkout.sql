-- No checkout channel is enabled on hosted databases. The development runner
-- explicitly restores these grants after verifying its local cluster binding.
revoke execute on function
  public.submit_payment(uuid, text, text, integer),
  public.review_payment(uuid, boolean),
  public.withdraw_receipt(uuid, uuid),
  public.simulate_payment(uuid, uuid, text, integer, uuid, text)
from public, anon, authenticated, service_role;
