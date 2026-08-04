CREATE TABLE "NumberSequence" (
    "id" UUID NOT NULL,
    "tenantId" UUID NOT NULL,
    "prefix" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NumberSequence_pkey" PRIMARY KEY ("id")
);

INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
SELECT md5("tenantId"::text || ':CUS:' || split_part("code", '-', 2))::uuid, "tenantId", 'CUS', split_part("code", '-', 2)::integer, MAX(split_part("code", '-', 3)::integer), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Customer"
GROUP BY "tenantId", split_part("code", '-', 2);

INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
SELECT md5("tenantId"::text || ':ENQ:' || split_part("number", '-', 2))::uuid, "tenantId", 'ENQ', split_part("number", '-', 2)::integer, MAX(split_part("number", '-', 3)::integer), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Enquiry"
GROUP BY "tenantId", split_part("number", '-', 2);

INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
SELECT md5("tenantId"::text || ':ITI:' || split_part("number", '-', 2))::uuid, "tenantId", 'ITI', split_part("number", '-', 2)::integer, MAX(split_part("number", '-', 3)::integer), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Itinerary"
GROUP BY "tenantId", split_part("number", '-', 2);

INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
SELECT md5("tenantId"::text || ':QUO:' || split_part("number", '-', 2))::uuid, "tenantId", 'QUO', split_part("number", '-', 2)::integer, MAX(split_part("number", '-', 3)::integer), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Quotation"
GROUP BY "tenantId", split_part("number", '-', 2);

INSERT INTO "NumberSequence" ("id", "tenantId", "prefix", "year", "value", "createdAt", "updatedAt")
SELECT md5("tenantId"::text || ':BKG:' || split_part("number", '-', 2))::uuid, "tenantId", 'BKG', split_part("number", '-', 2)::integer, MAX(split_part("number", '-', 3)::integer), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Booking"
GROUP BY "tenantId", split_part("number", '-', 2);

CREATE UNIQUE INDEX "NumberSequence_tenantId_prefix_year_key" ON "NumberSequence"("tenantId", "prefix", "year");
CREATE INDEX "NumberSequence_tenantId_year_idx" ON "NumberSequence"("tenantId", "year");

ALTER TABLE "NumberSequence" ADD CONSTRAINT "NumberSequence_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
