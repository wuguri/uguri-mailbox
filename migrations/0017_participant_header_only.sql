-- Header-only credentials (보안 보강): a key presented in the URL (?k=) or in a JSON body (k) is refused with
-- the same 403 as `forbidden`, so an address that was logged, kept in browser history or sent as a Referer
-- cannot be replayed. The flag is set at issuance for every participant whose connection text is header-only
-- (delivery = 'header'); participants issued before this column existed keep 0 until they are reissued, so a
-- working address key is never cut off by an upgrade.
ALTER TABLE participants ADD COLUMN header_only INTEGER NOT NULL DEFAULT 0;
