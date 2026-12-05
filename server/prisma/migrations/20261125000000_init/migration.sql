-- CreateEnum
CREATE TYPE "PublicationType" AS ENUM ('produit', 'service', 'logement', 'emploi', 'evenement', 'question');

-- CreateEnum
CREATE TYPE "TokenKind" AS ENUM ('VERIFY_EMAIL', 'RESET_PASSWORD');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "nom" VARCHAR(100) NOT NULL,
    "email_uqo" VARCHAR(150) NOT NULL,
    "mot_de_passe_hash" TEXT NOT NULL,
    "programme" VARCHAR(150),
    "competences" VARCHAR(500),
    "bio" VARCHAR(500),
    "nouveau_arrivant" BOOLEAN NOT NULL DEFAULT false,
    "photo_url" TEXT,
    "email_verifie_le" TIMESTAMPTZ(6),
    "cree_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
    -- Défense en profondeur : seul un courriel institutionnel en minuscules est accepté.
    CONSTRAINT "users_email_uqo_format" CHECK ("email_uqo" ~ '^[a-z0-9._%+-]+@uqo\.ca$')
);

-- CreateTable
CREATE TABLE "publications" (
    "id" SERIAL NOT NULL,
    "auteur_id" INTEGER NOT NULL,
    "type" "PublicationType" NOT NULL,
    "titre" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "cree_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comments" (
    "id" SERIAL NOT NULL,
    "publication_id" INTEGER NOT NULL,
    "auteur_id" INTEGER NOT NULL,
    "contenu" TEXT NOT NULL,
    "cree_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "likes" (
    "id" SERIAL NOT NULL,
    "publication_id" INTEGER NOT NULL,
    "auteur_id" INTEGER NOT NULL,

    CONSTRAINT "likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "messages" (
    "id" SERIAL NOT NULL,
    "expediteur_id" INTEGER NOT NULL,
    "destinataire_id" INTEGER NOT NULL,
    "publication_id" INTEGER,
    "contenu" TEXT NOT NULL,
    "envoye_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lu_le" TIMESTAMPTZ(6),

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "messages_pas_soi_meme" CHECK ("expediteur_id" <> "destinataire_id")
);

-- CreateTable
CREATE TABLE "auth_tokens" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "kind" "TokenKind" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expire_le" TIMESTAMPTZ(6) NOT NULL,
    "cree_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_uqo_key" ON "users"("email_uqo");

-- CreateIndex
CREATE INDEX "idx_publications_type_date" ON "publications"("type", "cree_le" DESC);

-- CreateIndex
CREATE INDEX "idx_publications_date" ON "publications"("cree_le" DESC);

-- CreateIndex
CREATE INDEX "idx_publications_auteur" ON "publications"("auteur_id");

-- CreateIndex
CREATE INDEX "idx_publications_metadata" ON "publications" USING GIN ("metadata");

-- CreateIndex
CREATE INDEX "idx_comments_publication" ON "comments"("publication_id", "cree_le");

-- CreateIndex
CREATE UNIQUE INDEX "likes_publication_id_auteur_id_key" ON "likes"("publication_id", "auteur_id");

-- CreateIndex
CREATE INDEX "idx_messages_paire" ON "messages"("expediteur_id", "destinataire_id", "envoye_le" DESC);

-- CreateIndex
CREATE INDEX "idx_messages_non_lus" ON "messages"("destinataire_id", "lu_le");

-- CreateIndex
CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "idx_auth_tokens_user" ON "auth_tokens"("user_id", "kind");

-- AddForeignKey
ALTER TABLE "publications" ADD CONSTRAINT "publications_auteur_id_fkey" FOREIGN KEY ("auteur_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comments" ADD CONSTRAINT "comments_auteur_id_fkey" FOREIGN KEY ("auteur_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "likes" ADD CONSTRAINT "likes_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "likes" ADD CONSTRAINT "likes_auteur_id_fkey" FOREIGN KEY ("auteur_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_expediteur_id_fkey" FOREIGN KEY ("expediteur_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_destinataire_id_fkey" FOREIGN KEY ("destinataire_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "publications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
