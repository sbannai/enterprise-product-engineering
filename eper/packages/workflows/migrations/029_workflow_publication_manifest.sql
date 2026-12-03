-- Add immutable publication manifest metadata.
-- Historical definitions remain explicitly legacy_unverified.
-- No existing definition rows are updated or backfilled.
BEGIN;

ALTER TABLE public.eper_workflow_definition_versions
  ADD COLUMN publication_manifest_status varchar(24) NOT NULL
    DEFAULT 'legacy_unverified',
  ADD COLUMN publication_manifest jsonb,
  ADD COLUMN publication_manifest_digest char(64);

ALTER TABLE public.eper_workflow_definition_versions
  ADD CONSTRAINT eper_workflow_definition_manifest_status_check
    CHECK (publication_manifest_status IN ('legacy_unverified', 'verified')),
  ADD CONSTRAINT eper_workflow_definition_manifest_digest_check
    CHECK (
      publication_manifest_digest IS NULL
      OR publication_manifest_digest ~ '^[a-f0-9]{64}$'
    ),
  ADD CONSTRAINT eper_workflow_definition_manifest_consistency_check
    CHECK (
      (
        publication_manifest_status = 'legacy_unverified'
        AND publication_manifest IS NULL
        AND publication_manifest_digest IS NULL
      )
      OR
      (
        publication_manifest_status = 'verified'
        AND publication_manifest IS NOT NULL
        AND jsonb_typeof(publication_manifest) = 'object'
        AND publication_manifest_digest IS NOT NULL
      )
    );

COMMENT ON COLUMN public.eper_workflow_definition_versions.publication_manifest_status
  IS 'verified for new manifest-backed publications; legacy_unverified for historical publications';

COMMIT;
