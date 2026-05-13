import re
from django.db import models

from products.models import Product

# --- Lexique élargi (FR / symptômes / intentions) ---
SYMPTOM_KEYWORDS = {
    'acne': [
        'acne', 'acné', 'bouton', 'boutons', 'imperfection', 'imperfections', 'peau grasse',
        'points noirs', 'comedon', 'comédons', 'sebum', 'sébum', 'effaclar',
    ],
    'dry': [
        'peau seche', 'peau sèche', 'sèche', 'seche', 'déshydratée', 'déshydraté', 'tiraillement',
        'pull', 'dessechee', 'desséchée', 'squame', 'écaille',
    ],
    'sensitive': [
        'sensible', 'sensibilité', 'irritée', 'irrité', 'rougeurs', 'rougeur', 'réactive',
        'démangeaison', 'demangeaison', 'brûle', 'brule', 'picote',
    ],
    'antiaging': [
        'anti-âge', 'anti age', 'ride', 'rides', 'vieillissement', 'fermeté', 'relâchement',
        'rides profondes', 'ridules', 'antioxydant', 'vitamine c',
    ],
    'hydration': [
        'hydratation', 'hydrater', 'hydratant', 'déshydratée', 'déshydraté', 'barrière',
        'repulper', 'éclat', 'terne',
    ],
    'cleansing': [
        'nettoyant', 'nettoyage', 'démaquillant', 'demaquillant', 'double nettoyage',
        'micellaire', 'gel moussant', 'make-up', 'maquillage',
    ],
    'solar': [
        'soleil', 'solaire', 'spf', 'uv', 'uvb', 'uva', 'coup de soleil', 'photovieillissement',
        'protection solaire',
    ],
    'lips': ['lèvres', 'levres', 'gercées', 'gercee', 'stick lèvre', 'baume lèvre'],
    'eczema': [
        'eczema', 'eczéma', 'atopie', 'atopique', 'dermite', 'squames',
    ],
    'rosacea': ['rosacée', 'rosacea', 'couperose', 'flush'],
    'pigmentation': [
        'taches', 'hyperpigmentation', 'melasma', 'taches brunes', 'tache pigmentaire', 'unifier le teint',
    ],
    'pores': ['pores dilatés', 'grain de peau', 'texture irrégulière', 'pores', 'pore'],
}

CATEGORY_MAP = {
    'acne': ['Nettoyant', 'Masque', 'Soin visage', 'Sérum'],
    'dry': ['Soin visage', 'Sérum'],
    'sensitive': ['Soin visage', 'Sérum'],
    'antiaging': ['Soin visage', 'Sérum'],
    'hydration': ['Soin visage', 'Sérum'],
    'cleansing': ['Nettoyant'],
    'solar': ['Solaire'],
    'lips': ['Lèvres'],
    'eczema': ['Soin visage'],
    'rosacea': ['Soin visage', 'Sérum'],
    'pigmentation': ['Sérum', 'Soin visage'],
    'pores': ['Nettoyant', 'Masque', 'Soin visage'],
}

RECOMMENDATION_MESSAGES = {
    'acne': (
        "Pour une peau à tendance acnéique, privilégiez des textures non comédogènes, des actifs comme "
        "le zinc, la niacinamide ou les acides doux — et une routine minimaliste. Voici des références adaptées."
    ),
    'dry': (
        "Pour nourrir une peau sèche ou tiraillements, misez sur les céramides, acide hyaluronique et "
        "baumes relipidants. Voici une sélection pour retrouver confort et souplesse."
    ),
    'sensitive': (
        "Pour apaiser une peau sensible ou réactive, choisissez des formules sans parfum, testées sous "
        "contrôle dermatologique. Voici des options douces."
    ),
    'antiaging': (
        "Pour le fermeté et les ridules, combinez protection solaire quotidienne, antioxydants et soins de nuit ciblés. "
        "Voici des produits souvent recommandés."
    ),
    'hydration': (
        "Pour booster l’hydratation, alternez sérum léger et crème occlusive selon votre sensation de confort. "
        "Voici des produits hydratants populaires."
    ),
    'cleansing': (
        "Un bon nettoyage respecte le pH et la barrière cutanée : micellaire doux le soir, gel sans sulfate si peau mixte. "
        "Voici des nettoyants efficaces."
    ),
    'solar': (
        "La protection UV quotidienne limite taches et vieillissement photo‑induit : appliquez une quantité suffisante "
        "et renouvelez. Voici des écrans adaptés."
    ),
    'lips': (
        "Pour des lèvres fragiles, préférez des baumes riches en beurre de karité ou céramides. Voici des soins lèvres."
    ),
    'eczema': (
        "Les peaux très sèches ou atopiques réagissent bien aux textures riches et aux ingrédients apaisants "
        "(niacinamide, eau thermale). Ce n’est pas un diagnostic médical — consultez si poussées importantes."
    ),
    'rosacea': (
        "Les peaux à rosacée tolèrent mal les irritants : évitez frottements, alcool fort et excès de chaleur. "
        "Voici des soins doux ; un dermatologue peut prescrire un traitement si besoin."
    ),
    'pigmentation': (
        "Pour l’hyperpigmentation, la SPF quotidienne est indispensable ; les actifs comme vitamine C ou acides "
        "peuvent aider sur le long terme. Voici des références souvent utilisées."
    ),
    'pores': (
        "Les pores dilatés s’atténuent avec nettoyage régulier et actifs comme BHA ou niacinamide — sans miracle instantané. "
        "Voici des produits adaptés."
    ),
}

BRAND_ALIASES = [
    ('CeraVe', ['cerave', 'cera ve']),
    ('Bioderma', ['bioderma']),
    ('The Ordinary', ['the ordinary', 'ordinary', 'deciem']),
    ('La Roche-Posay', ['la roche', 'laroche', 'effaclar', 'anthelios', 'lipikar', 'roche-posay']),
    ('Vichy', ['vichy', 'mineral 89', 'minéral 89']),
    ('Eucerin', ['eucerin', 'eucerine']),
    ('Avène', ['avene', 'avène', 'eau thermale']),
    ('SVR', ['svr']),
    ('Nuxe', ['nuxe']),
]

STOPWORDS = frozenset({
    'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'et', 'ou', 'à', 'a', 'en', 'pour', 'avec',
    'sans', 'sur', 'dans', 'par', 'que', 'qui', 'est', 'son', 'sa', 'ses', 'mon', 'ma', 'mes',
    'the', 'me', 'te', 'se', 'pas', 'plus', 'très', 'tres', 'trop', 'bien', 'mal', 'comment',
    'pourquoi', 'avez', 'avez-vous', 'une', 'des', 'aux',
})

MEDICAL_ESCALATION = (
    'plaie ouverte', 'saignement', 'allergie sévère', 'œdème', 'angio', 'fièvre', 'infection',
    'ulcère', 'brûlure grave', 'brulure grave', 'mélanome', 'cancer peau',
)


def _normalize(message: str) -> str:
    return (message or '').lower().strip()


def find_brand_in_message(message: str) -> str | None:
    low = _normalize(message)
    for brand, aliases in BRAND_ALIASES:
        for alias in aliases:
            if alias in low:
                return brand
    return None


def find_recommendation_topic(message: str) -> str | None:
    normalized = _normalize(message)
    # Longest keywords first for specificity
    ordered = sorted(
        ((topic, kw) for topic, kws in SYMPTOM_KEYWORDS.items() for kw in kws),
        key=lambda x: len(x[1]),
        reverse=True,
    )
    for topic, keyword in ordered:
        if keyword in normalized:
            return topic
    return None


def extract_search_terms(message: str) -> list[str]:
    raw = re.findall(r"[a-zàâäéèêëïîôùûçâÄÉÈÊËïîôùû'-]{3,}", _normalize(message))
    out: list[str] = []
    for w in raw:
        if w in STOPWORDS:
            continue
        out.append(w)
    return out[:12]


def catalog_term_products(message: str, queryset):
    terms = extract_search_terms(message)
    if len(terms) < 1:
        return Product.objects.none()
    q_filter = models.Q()
    for t in terms:
        q_filter |= (
            models.Q(name__icontains=t)
            | models.Q(description__icontains=t)
            | models.Q(brand__icontains=t)
            | models.Q(ingredients__icontains=t)
        )
    return queryset.filter(q_filter).distinct().order_by('-reviews')


def recommend_products(message: str):
    queryset = Product.objects.filter(is_active=True)

    brand = find_brand_in_message(message)
    if brand:
        by_brand = queryset.filter(brand__iexact=brand).order_by('-reviews')[:6]
        if not by_brand.exists():
            by_brand = queryset.filter(brand__icontains=brand.split()[0]).order_by('-reviews')[:6]
        if by_brand.exists():
            msg = (
                f"Voici une sélection **{brand}** disponible chez L’Elixir. "
                "Besoin d’affiner (peau sensible, SPF, anti‑imperfections) ? Décrivez votre routine."
            )
            return by_brand, msg

    topic = find_recommendation_topic(message)

    if topic is None:
        cat_hits = catalog_term_products(message, queryset)[:6]
        if cat_hits.exists():
            return cat_hits, (
                "D’après votre message, voici des produits qui correspondent aux termes ou marques évoqués. "
                "Si ce n’est pas ce que vous cherchiez, précisez votre type de peau ou votre objectif."
            )
        return queryset.order_by('-reviews')[:6], (
            "**Je n’ai pas reconnu un besoin précis.** Voici des produits très appréciés par nos clients. "
            "Pour une reco plus juste, écrivez par exemple : « peau sensible et rougeurs », « anti‑taches », "
            "« SPF quotidien », ou une marque (CeraVe, La Roche‑Posay…)."
        )

    # --- Cas spécial : taches brunes / hyperpigmentation ---
    # Objectif : toujours proposer au moins 1 SPF + 1 sérum, même si l’utilisateur n’a pas précisé tout le contexte.
    if topic == 'pigmentation':
        low = _normalize(message)
        skin_hint = None
        if any(k in low for k in ('peau grasse', 'peau mixte', 'brillance', 'acne', 'acné', 'bouton')):
            skin_hint = 'grasse'
        elif any(k in low for k in ('peau sèche', 'peau seche', 'tiraillement', 'déshydratée', 'deshydratee')):
            skin_hint = 'seche'
        elif any(k in low for k in ('peau sensible', 'sensible', 'rougeurs', 'irritée', 'irritee', 'réactive', 'reactive')):
            skin_hint = 'sensible'

        solar = list(queryset.filter(category__slug='solaire').order_by('-reviews')[:3])
        serums = list(queryset.filter(category__slug='serum').order_by('-reviews')[:4])

        # Petites priorités selon type de peau (sans LLM) : on trie simplement par présence de mots clés.
        def score_serum(p: Product) -> int:
            text = f"{p.name} {p.description or ''} {p.ingredients or ''}".lower()
            s = 0
            if 'vitamine c' in text or 'vitamin c' in text or 'ascorb' in text:
                s += 3
            if 'niacinamide' in text:
                s += 2
            if 'retinol' in text or 'rétinol' in text:
                s += 1
            if skin_hint == 'grasse' and ('niacinamide' in text or 'zinc' in text or 'salicy' in text):
                s += 2
            if skin_hint == 'seche' and ('hyalur' in text or 'panthenol' in text or 'ceramide' in text):
                s += 2
            if skin_hint == 'sensible' and ('b3' in text or 'panthenol' in text or 'cicaplast' in text):
                s += 2
            return s

        serums = sorted(serums, key=score_serum, reverse=True)[:3]

        recs: list[Product] = []
        seen: set[int] = set()
        for p in solar + serums:
            if p.pk not in seen:
                seen.add(p.pk)
                recs.append(p)

        msg = (
            "Je vois que vous souhaitez **réduire des taches brunes**. Pour obtenir un résultat, il faut :\n"
            "1) **SPF 50+ tous les jours** (sinon les taches reviennent) ;\n"
            "2) un **sérum ciblé** (vitamine C / niacinamide / rétinol selon tolérance).\n\n"
            "Voici une sélection (SPF + sérums) ; si vous me dites votre type de peau (grasse/sèche/sensible), "
            "je vous propose la combinaison la plus adaptée."
        )
        return recs[:6], msg

    category_names = CATEGORY_MAP.get(topic, [])
    filters = [
        models.Q(name__icontains=term)
        | models.Q(description__icontains=term)
        | models.Q(category__name__icontains=term)
        | models.Q(ingredients__icontains=term)
        for term in SYMPTOM_KEYWORDS[topic]
    ]

    query = filters.pop() if filters else None
    for q in filters:
        query |= q

    recommendations = queryset.filter(query).distinct()[:6] if query is not None else queryset[:6]

    if not recommendations.exists() and category_names:
        recommendations = queryset.filter(category__name__in=category_names).distinct()[:6]

    if not recommendations.exists():
        recommendations = queryset.order_by('-reviews')[:6]

    return recommendations, RECOMMENDATION_MESSAGES.get(
        topic, "Voici des produits qui pourraient correspondre à votre besoin."
    )


def _needs_medical_escalation(message: str) -> bool:
    low = _normalize(message)
    return any(k in low for k in MEDICAL_ESCALATION)


def _smalltalk_or_faq(message: str, queryset):
    low = _normalize(message)
    bestsellers = queryset.order_by('-reviews')[:6]

    if not low:
        return None

    if any(g in low for g in ('bonjour', 'salut', 'coucou', 'hey', 'hello', 'bonsoir')):
        return (
            "Bonjour et bienvenue chez **L’Elixir** ! Je peux vous orienter vers des soins parapharmacie "
            "(hydratation, acné, SPF, peaux sensibles…). Décrivez votre peau ou votre objectif, ou tapez une marque.",
            bestsellers,
        )

    if any(t in low for t in ('merci', 'thank', 'thanks')):
        return (
            "Avec plaisir ! Si vous souhaitez affiner une routine ou comparer deux textures, décrivez votre contexte.",
            bestsellers[:4],
        )

    if any(x in low for x in ('au revoir', 'bye', 'à plus', 'a plus')):
        return (
            "À très bientôt sur L’Elixir ! N’hésitez pas à revenir avec vos questions beauté.",
            Product.objects.none(),
        )

    if any(k in low for k in ('livraison', 'livrer', 'délai', 'expedition', 'expédition')):
        return (
            "**Livraison** : délais indicatifs affichés au panier (souvent 24–48 h au Maroc selon zone et transporteur). "
            "Pour le suivi précis, utilisez le mail/SMS dès expédition.",
            bestsellers[:4],
        )

    if any(k in low for k in ('retour', 'rembourser', 'remboursement', 'échange', 'echange')):
        return (
            "**Retours** : vous disposez en général d’un délai légal pour changer d’avis sur les produits éligibles "
            "(non ouverts si hygiène). Le détail figure dans nos CGV et la page « retours ».",
            bestsellers[:3],
        )

    if any(k in low for k in ('paiement', 'payer', 'carte', 'paypal', 'cod', 'espèce')):
        return (
            "**Paiement** : modes acceptés listés à la caisse (carte et autres options selon configuration du site). "
            "Les transactions sont sécurisées par notre prestataire de paiement.",
            bestsellers[:3],
        )

    if any(k in low for k in ('qui es-tu', 'qui es tu', 'tu es qui', 'rôle', 'role', 'assistant')):
        return (
            "Je suis l’assistante conseil **L’Elixir** : je propose des produits de parapharmacie selon vos symptômes "
            "et préférences, sans remplacer un avis médical.",
            bestsellers,
        )

    if any(k in low for k in ('routine', 'matin', 'soir', 'ordre', 'layering')):
        return (
            "**Routine type** : nettoyer → (option tonique léger) → sérum → crème → SPF le matin ; "
            "le soir, SPF omis, ajoutez actifs ciblés si tolérés. Toujours du plus fluide au plus riche.",
            bestsellers,
        )

    if any(k in low for k in ('grossesse', 'enceinte', 'allaitement', 'bb', 'bébé')):
        return (
            "**Grossesse / allaitement** : évitez certains rétinoïdes et acides forts sans avis médical. "
            "Privilégiez des formules minimalistes ; votre médecin ou pharmacien confirmera la compatibilité.",
            queryset.order_by('-reviews')[:6],
        )

    return None


def _assistant_pipeline(message: str):
    """Couche FAQ / sécurité puis recommandations catalogue."""
    queryset = Product.objects.filter(is_active=True)
    faq = _smalltalk_or_faq(message, queryset)
    if faq is not None:
        return faq

    if _needs_medical_escalation(message):
        recs = queryset.order_by('-reviews')[:6]
        return (
            "**Important** : votre message évoque un motif qui nécessite souvent un **avis médical urgent** "
            "(infection, brûlure sévère, signe allergique majeur…). Contactez un médecin ou les urgences sans attendre. "
            "En parapharmacie, seuls des soins de confort peuvent être évoqués — pas de diagnostic ici.",
            recs,
        )

    return recommend_products(message)


def product_assistant_answer(message: str, product: Product) -> tuple[str, list[Product]]:
    """Réponses contextualisées sur un produit consulté (sans LLM externe)."""
    low = (message or '').lower().strip()
    category = product.category.name if product.category_id else 'soin'
    parts: list[str] = []

    usage_kw = (
        'utiliser', 'usage', 'comment', 'appliquer', 'rôle', 'role', 'servir', 'cas',
        'moment', 'routine', 'fréquence', 'frequence', 'matin', 'soir',
    )
    ingredient_kw = ('ingrédient', 'ingredient', 'composition', 'formule', 'contient', 'actif')
    skin_kw = ('peau', 'type', 'convient', 'qui peut', 'sensible', 'grasse', 'seche', 'sèche', 'acné', 'acne')
    compat_kw = ('avec', 'combiner', 'autre produit', 'ensemble', 'layering')
    alt_kw = ('autre', 'alternative', 'similaire', 'proposer', 'recommand')

    if any(k in low for k in usage_kw):
        desc = (product.description or '').strip()
        parts.append(
            f"**{product.name}** ({product.brand}) — mode d’emploi et rôle :\n"
            + (desc[:1200] if desc else "Suivez les indications du fabricant sur l’emballage ou la notice officielle.")
        )
    if any(k in low for k in ingredient_kw):
        ing = (product.ingredients or '').strip()
        parts.append(
            '**Composition / ingrédients** :\n'
            + (ing[:1500] if ing else "Liste non renseignée dans notre catalogue — vérifiez l’étiquette du produit.")
        )
    if any(k in low for k in skin_kw):
        parts.append(
            f"Ce produit est classé en « {category} ». "
            "Pour un diagnostic ou des contre-indications (grossesse, pathologie), rapprochez-vous d’un professionnel de santé."
        )
    if any(k in low for k in compat_kw):
        parts.append(
            "En routine beauté, on applique souvent du plus fluide au plus riche (eau → sérum → crème). "
            "Évitez de cumuler plusieurs actifs irritants la même nuit sans avis adapté."
        )
    if any(k in low for k in ('prix', 'coût', 'cout', 'cher', 'tarif', 'budget')):
        parts.append(f"Prix affiché sur la boutique : **{product.price}** (promotions éventuelles sur la fiche).")

    if not parts:
        desc = (product.description or '')[:500]
        parts.append(
            f"Je suis l’assistante **L’Elixir**, focalisée sur **{product.name}** ({product.brand}, catégorie {category}). "
            "Demandez par exemple : « Comment l’utiliser ? », « Quels ingrédients ? », « Pour quelle peau ? ».\n\n"
            + (f"**Aperçu** : {desc}" if desc else "Que voulez-vous savoir sur ce produit ?")
        )

    bot_text = '\n\n'.join(parts)
    extra: list[Product] = []
    if any(k in low for k in alt_kw):
        extra = list(
            Product.objects.filter(is_active=True, category_id=product.category_id)
            .exclude(pk=product.pk)
            .order_by('-reviews')[:4]
        )
    return bot_text, extra


def chatbot_handle(message: str, product_id: int | None = None):
    if product_id:
        try:
            product = Product.objects.select_related('category').get(pk=product_id, is_active=True)
        except Product.DoesNotExist:
            recs, intro = recommend_products(message)
            return recs, "Ce produit est introuvable ou inactif. Voici d’autres suggestions :"
        text, extra = product_assistant_answer(message, product)
        seen = {product.pk}
        rec_list: list[Product] = [product]
        for p in extra:
            if p.pk not in seen:
                seen.add(p.pk)
                rec_list.append(p)
        if len(rec_list) < 4:
            more, _ = recommend_products(message)
            for p in more:
                if p.pk not in seen and len(rec_list) < 6:
                    seen.add(p.pk)
                    rec_list.append(p)
        return rec_list[:6], text

    recs, msg = _assistant_pipeline(message)
    return recs, msg