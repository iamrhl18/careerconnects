CREATE TABLE cc_listing (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title varchar(240) NOT NULL,
    company varchar(180) NOT NULL,
    location varchar(240) NOT NULL DEFAULT '',
    type varchar(20) NOT NULL CHECK (type IN ('JOB', 'INTERNSHIP')),
    workplace varchar(20) NOT NULL CHECK (workplace IN ('REMOTE', 'HYBRID', 'ONSITE', 'UNSPECIFIED')),
    description text NOT NULL,
    apply_url text NOT NULL DEFAULT '',
    deadline date,
    source varchar(20) NOT NULL DEFAULT 'MANUAL',
    external_key text UNIQUE,
    listed_at timestamptz NOT NULL DEFAULT now(),
    closed boolean NOT NULL DEFAULT false,
    hidden boolean NOT NULL DEFAULT false
);
CREATE INDEX cc_listing_browse ON cc_listing (type, listed_at DESC, id DESC) WHERE NOT hidden AND NOT closed;
