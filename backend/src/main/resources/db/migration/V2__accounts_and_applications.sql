CREATE TABLE cc_user (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email varchar(320) NOT NULL,
    password_hash varchar(100) NOT NULL,
    full_name varchar(120) NOT NULL,
    location varchar(240) NOT NULL DEFAULT '',
    headline varchar(180) NOT NULL DEFAULT '',
    bio varchar(2000) NOT NULL DEFAULT '',
    photo_url varchar(2048) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX cc_user_email_lower_uq ON cc_user (lower(email));

CREATE TABLE cc_application (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id bigint NOT NULL REFERENCES cc_user(id) ON DELETE CASCADE,
    listing_id bigint NOT NULL REFERENCES cc_listing(id) ON DELETE CASCADE,
    status varchar(24) NOT NULL DEFAULT 'SAVED'
        CHECK (status IN ('SAVED', 'APPLIED', 'ASSESSMENT', 'INTERVIEW', 'OFFER', 'REJECTED', 'WITHDRAWN')),
    applied_at timestamptz,
    notes varchar(1000) NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, listing_id)
);
CREATE INDEX cc_application_user_updated ON cc_application (user_id, updated_at DESC);
