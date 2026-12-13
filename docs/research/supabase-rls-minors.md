# Supabase Auth and Row Level Security for users under 18

**Research date:** 2026-12-14

## Summary

Supabase Auth establishes identity and issues JWTs; PostgreSQL Row Level Security (RLS) authorizes access to rows when requests carry those tokens. The Supabase documentation reviewed describes these mechanisms, but does not document a built-in age-verification, guardian-consent, or under-18 eligibility workflow. Treat age and consent handling as application requirements and get jurisdiction-specific legal review before launch.

“Under 18” is not one universal online-consent threshold. For example, U.S. COPPA focuses on children under 13 in covered services, while GDPR Article 8 sets a 13–16 range for a particular consent-based processing situation. Do not encode a single global age-18 rule as if it were required everywhere.

## What Supabase provides

- Auth supports identity methods such as passwords, magic links, OTP, social sign-in, and SSO. Supabase Auth uses JWTs, and requests made with a user’s Auth token can be scoped by RLS. Authentication answers who signed in; the application still has to decide what that person may access. [Supabase Auth overview](https://supabase.com/docs/guides/auth)
- In RLS, `auth.uid()` identifies the user making the request. Policies apply to each table access: `USING` limits existing rows a request can see or change, and `WITH CHECK` constrains inserted or updated row values. Write policies for each intended operation and role. [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)
- Supabase recommends protecting application profile data in the exposed `public` schema with RLS and only the grants each database role needs. The Auth schema itself is not exposed through the generated API. [Supabase User Management](https://supabase.com/docs/guides/auth/managing-user-data)
- Do not make authorization depend on `user_metadata`: users can edit it. Supabase custom access-token hooks can add server-controlled claims for authorization, and those claims can be consumed by RLS. Avoid putting birth dates or other sensitive details into JWT claims; a narrow status claim is preferable when a token snapshot is appropriate. [Supabase Users](https://supabase.com/docs/guides/auth/users) · [Custom Claims and RBAC](https://supabase.com/docs/guides/auth/custom-claims-and-role-based-access-control-rbac) · [JWT guide](https://supabase.com/docs/guides/auth/jwts)
- Supabase’s `service_role` / secret key bypasses RLS. Keep it on trusted servers only; never expose it in a browser or mobile client. RLS policies also do not remove SQL grants, so grants and policies must both be correct. [Supabase RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security)

## Design implications for a minors-aware application

1. **Set the product and legal rules first.** Define target countries, age bands, service audience, processing purposes, and the legal basis for each purpose. Age-based gating is a product/compliance decision, not a Supabase Auth setting.
2. **Minimize intake data.** Where practical, collect an eligibility band or an “eligible / restricted / pending” state rather than a full date of birth. If the service is covered by COPPA, the FTC describes age-neutral screening for certain mixed-audience services and says personal information must not be collected before the screen in that case. Covered operators generally need notice and verifiable parental consent before collecting personal information from children under 13, subject to limited exceptions. [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions) · [FTC COPPA compliance plan](https://www.ftc.gov/business-guidance/resources/childrens-online-privacy-protection-rule-six-step-compliance-plan-your-business)
3. **Keep eligibility and guardian consent server-controlled.** Store the minimum necessary age/eligibility band, jurisdiction, consent state, verification evidence reference, and timestamps in a dedicated table with restrictive grants and RLS. Do not accept a child’s client-submitted metadata as proof of age or parental consent. Model a verified guardian relationship explicitly and grant only the specific actions the guardian should have; do not equate a shared email or an unverified account link with authority.
4. **Enforce access at the database boundary.** Enable RLS on every exposed table containing user or child data. A basic ownership policy should bind rows to `auth.uid()`; add a separate server-verified eligibility/consent condition wherever product rules require it. Use `WITH CHECK` on writes to prevent users changing ownership or writing a more privileged state. If status is put in JWT claims via an Auth Hook, remember policies then see a token snapshot; for immediately revocable consent, check authoritative database state or require token refresh as part of the revocation flow.
5. **Test the full access matrix.** Test anonymous users, eligible minors, restricted or pending minors, guardians, adults, and privileged server operations. Verify read, insert, update, and delete separately; check that users cannot edit their own age/consent status or change row ownership. Test with ordinary user credentials, not only an administrator key that bypasses RLS.
6. **Plan withdrawal, deletion, and retention.** COPPA guidance includes ongoing parent rights and reasonable security, retention, and deletion procedures. Deleting an Auth user does not immediately make an already issued JWT expire; Supabase notes that the JWT remains valid until its expiry. Account disablement and deletion flows therefore need to account for active sessions and any data retained elsewhere. [FTC COPPA compliance plan](https://www.ftc.gov/business-guidance/resources/childrens-online-privacy-protection-rule-six-step-compliance-plan-your-business) · [Supabase User Management](https://supabase.com/docs/guides/auth/managing-user-data)

## Jurisdiction examples and limits

- **United States:** COPPA applies to covered operators of child-directed sites or services collecting personal information from under-13s, and to general-audience services with actual knowledge of such collection. It is not a general rule that everyone under 18 requires parental consent. Applicability depends on the service, data, and facts. [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- **European Union:** GDPR Article 8 applies when processing is based on consent under Article 6(1)(a) in relation to an information-society service offered directly to a child. The default age is 16; a Member State may lower it, but not below 13. Below the applicable age, parental-responsibility consent or authorization is required, with reasonable efforts to verify it. This is not the only GDPR rule relevant to children, and it does not mean all processing must use consent. [GDPR, Article 8 and Recital 38](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng)
- These examples are not a global compliance map or legal advice. Determine local rules and service-specific obligations before deciding whether to allow an account, collect data, or request guardian consent.

## Sources

- [Supabase Auth overview](https://supabase.com/docs/guides/auth)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase User Management](https://supabase.com/docs/guides/auth/managing-user-data)
- [Supabase Users and metadata](https://supabase.com/docs/guides/auth/users)
- [Supabase Custom Claims and RBAC](https://supabase.com/docs/guides/auth/custom-claims-and-role-based-access-control-rbac)
- [Supabase JWT guide](https://supabase.com/docs/guides/auth/jwts)
- [FTC COPPA FAQ](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
- [FTC COPPA compliance plan](https://www.ftc.gov/business-guidance/resources/childrens-online-privacy-protection-rule-six-step-compliance-plan-your-business)
- [GDPR Regulation (EU) 2016/679](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng)
