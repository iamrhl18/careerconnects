CREATE TABLE cc_employer (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email varchar(320) NOT NULL UNIQUE,
    password_hash varchar(150) NOT NULL,
    profile jsonb NOT NULL DEFAULT '{}',
    domain varchar(253),
    status varchar(15) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT','PENDING','APPROVED','REJECTED','SUSPENDED')),
    reason varchar(1000) NOT NULL DEFAULT '',
    revision integer NOT NULL DEFAULT 0,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX cc_verified_domain ON cc_employer(domain) WHERE status IN ('APPROVED','SUSPENDED');
ALTER TABLE cc_listing ADD COLUMN employer_id bigint REFERENCES cc_employer(id),
    ADD COLUMN employer_job jsonb;
CREATE INDEX cc_listing_owner ON cc_listing(employer_id) WHERE employer_id IS NOT NULL;
CREATE TABLE cc_report (
    listing_id bigint REFERENCES cc_listing(id) ON DELETE CASCADE,
    user_id bigint REFERENCES cc_user(id) ON DELETE CASCADE,
    reason varchar(1000) NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    resolved boolean NOT NULL DEFAULT false,
    PRIMARY KEY(listing_id,user_id)
);
