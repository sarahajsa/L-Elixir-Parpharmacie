"""Génère backend/scripts/products_seed.sql — 110 produits parapharmacie, EAN-13 valides."""
from __future__ import annotations

import random
import re
import string
import unicodedata


def ean13_from_base12(base12: str) -> str:
    """Clé de contrôle EAN-13 (positions impaires depuis la gauche somme ×1, paires ×3)."""
    assert len(base12) == 12 and base12.isdigit()
    odd = sum(int(base12[i]) for i in range(0, 12, 2))
    even = sum(int(base12[i]) for i in range(1, 12, 2))
    total = odd + even * 3
    check = (10 - (total % 10)) % 10
    return base12 + str(check)


def sql_escape(s: str) -> str:
    return s.replace("'", "''")


def slugify(name: str, suffix: str = "") -> str:
    nk = unicodedata.normalize("NFKD", name + suffix)
    raw = "".join(c for c in nk if not unicodedata.combining(c))
    raw = raw.lower()
    raw = re.sub(r"[^a-z0-9]+", "-", raw)
    raw = re.sub(r"-+", "-", raw).strip("-")
    return raw[:210] or "produit"


PRODUCT_LINES: list[tuple[int, str, str, str, str, str]] = [
    # cat_id, brand, produit, taille affichée, desc L1, desc L2
    (1, "CeraVe", "Crème hydratante visage et corps", "454 g", "Texture riche aux 3 céramides essentiels.", "Rétablit la barrière cutanée des peaux très sèches."),
    (2, "The Ordinary", "Niacinamide 10% + Zinc 1%", "60 ml", "Sérum anti-imperfections et régulation du sébum.", "Texture aqueuse ; appliquez avant la crème."),
    (3, "Bioderma", "Sensibio Gel moussant", "200 ml", "Gel nettoyant apaisant pour peaux sensibles.", "Respecte le pH physiologique ; réduit les tiraillements."),
    (4, "La Roche-Posay", "Anthelios UVMune 400 SPF50+", "50 ml", "Protection UV très large contre les UV longs.", "Texture fluide invisible pour peaux sensibles."),
    (5, "Nuxe", "Rêve de Miel Stick lèvres", "4 g", "Stick nourrissant au miel et huiles végétales.", "Répare les lèvres abîmées au quotidien."),
    (6, "Vichy", "Masque Mineral mask peaux sensibles", "75 ml", "Masque apaisant à l’argile et eau thermale.", "Laisser poser 5 minutes ; rincer à l’eau tiède."),
    (1, "Eucerin", "Anti-Pigment Dual Serum", "30 ml", "Double sérum anti-taches brunes.", "Associe Thiamidol™ à de l’acide hyaluronique."),
    (2, "SVR", "Ampoule [C] Anti-Ox", "30 ml", "Sérum vitamine C stabilisée pour l’éclat.", "Texture aqueuse ; compléter avec SPF le jour."),
    (3, "Avène", "Cleanance Gel nettoyant", "400 ml", "Gel purifiant pour peaux grasses à imperfections.", "À l’eau thermale Avène ; sans savon agressif."),
    (4, "Vichy", "Capital Soleil UV Age SPF50", "40 ml", "Fluide solaire anti-âge avec niacinamide.", "Protection quotidienne contre UV et pollution."),
    (5, "Bioderma", "Atoderm Stick lèvres", "4 g", "Baume réparateur pour lèvres très sèches.", "Sans parfum ; tolérance optimale."),
    (6, "La Roche-Posay", "Masque Hydraphase intense", "50 ml", "Masque réhydratant à l’acide hyaluronique.", "Effet cocooning ; laisser poser 10 minutes."),
    (1, "La Roche-Posay", "Cicaplast Baume B5+", "100 ml", "Baume réparateur multi-usages pour peaux fragilisées.", "Peaux irritées, gerçures locales ou après soins."),
    (2, "The Ordinary", "Hyaluronic Acid 2% + B5", "60 ml", "Hydratation à l’acide hyaluronique et vitamine B5.", "Couche sous la crème ou le SPF."),
    (3, "CeraVe", "Gel moussant hydratant", "236 ml", "Nettoyant aux céramides pour visage et corps.", "Peaux normales à sèches ; texture mousse onctueuse."),
    (4, "Bioderma", "Photoderm MAX SPF50+ Aquafluide", "40 ml", "Fluide solaire très haute protection.", "Texture légère ; peaux sensibles au soleil."),
    (5, "Eucerin", "Dryness lip balm", "10 ml", "Baume lèvres pour sécheresse intense.", "À base de céramides et d’huiles nourrissantes."),
    (6, "SVR", "Masque hydratant Physiopure", "50 ml", "Masque hydratant pour peaux déshydratées.", "Usage hebdomadaire pour booster le confort."),
    (1, "Vichy", "Liftactiv Supreme crème jour", "50 ml", "Crème fermeté et anti-rides pour peaux matures.", "Texture riche non grasse ; SPF intégré selon version."),
    (2, "Nuxe", "Super Sérum [10]", "30 ml", "Sérum anti-âge global aux extraits naturels.", "Parfum délicat ; à associer à une crème de jour."),
    (3, "Eucerin", "DermatoClean gel moussant", "200 ml", "Gel nettoyant pour peaux sensibles.", "Sans parfum ; préserve la barrière hydrolipidique."),
    (4, "Avène", "Solaire Intense Protect SPF50+", "150 ml", "Lait solaire très haute protection.", "Peaux hypersensibles au soleil ; résistant à l’eau."),
    (5, "La Roche-Posay", "Cicaplast lèvres baume", "7,5 ml", "Baume barrière pour lèvres très abîmées.", "Texture fondante ; réparation intense."),
    (6, "CeraVe", "Masque réparateur nuit", "50 ml", "Masque nuit aux céramides pour barrière cutanée.", "Peaux desséchées par le climat ou les traitements."),
]


ING_POOL = [
    "Aqua, Glycerin, Niacinamide, Panthenol, Sodium Hyaluronate",
    "Aqua, Dimethicone, Glycerin, Ceramide NP, Ceramide AP, Phytosphingosine",
    "Aqua, Thermal Spring Water, Peg-7 Glyceryl Cocoate, Sodium Lauroyl Sarcosinate",
    "Aqua, Homosalate, Octocrylene, Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine",
    "Butyrospermum Parkii Butter, Cera Alba, Helianthus Annuus Seed Oil",
    "Kaolin, Illite, Glycerin, Zinc Oxide, Chamomilla Recutita Flower Extract",
]


def main() -> None:
    random.seed(20260506)
    rows: list[str] = []
    used_slug: set[str] = set()
    used_bc: set[str] = set()

    for i in range(110):
        cat_id, brand, pname, size_label, d1, d2 = PRODUCT_LINES[i % len(PRODUCT_LINES)]
        # Suffixe référence pour garantir 110 libellés distincts (évite doublons catalogue).
        name = f"{brand} {pname} {size_label} — réf. {7100 + i}"
        base_slug = slugify(name)
        slug = base_slug
        n = 0
        while slug in used_slug:
            n += 1
            slug = slugify(name, f"-{n}")
        used_slug.add(slug)

        desc = f"{d1} {d2}"

        price = round(30 + random.random() * 370, 2)
        if random.random() < 0.28:
            old_price = "NULL"
        else:
            old_price = str(round(price * (1.06 + random.random() * 0.12), 2))

        stock = random.randint(10, 100)
        rating = round(4.0 + random.random() * 0.99, 2)
        if rating > 5.0:
            rating = 5.0
        reviews = random.randint(10, 500)

        badges = ("Top", "Best Seller", "Trending", None)
        badge = badges[i % 4]
        badge_sql = "NULL" if badge is None else f"'{badge}'"

        ingredients = ING_POOL[i % len(ING_POOL)]

        base12 = str(611000200000 + i).zfill(12)
        barcode = ean13_from_base12(base12)
        assert barcode not in used_bc
        used_bc.add(barcode)

        suf = "".join(random.choices(string.ascii_uppercase + string.digits, k=9))
        image = f"https://m.media-amazon.com/images/I/71{suf}._SL1500_.jpg"

        rows.append(
            "("
            f"'{sql_escape(name)}', '{sql_escape(slug)}', '{sql_escape(desc)}', "
            f"{price}, {old_price}, {stock}, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, "
            f"{cat_id}, {badge_sql}, '{sql_escape(brand)}', '{sql_escape(image)}', "
            f"'{sql_escape(ingredients)}', {rating}, {reviews}, '{barcode}')"
        )

    sql = (
        "INSERT INTO products_product "
        "(name, slug, description, price, old_price, count_in_stock, is_active, "
        "created_at, updated_at, category_id, badge, brand, image, ingredients, rating, reviews, barcode)\nVALUES\n"
        + ",\n".join(rows)
        + ";"
    )

    out_path = __file__.replace("generate_products_seed_sql.py", "products_seed.sql")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(sql)


if __name__ == "__main__":
    main()
