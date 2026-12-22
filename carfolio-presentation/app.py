import os
import re
from datetime import datetime
from flask import Flask, render_template, request, flash, redirect, url_for

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "carfolio-presentation-secret-2026")

# Données des villes et garages partenaires agréés (Tétouan - M'diq - Fnideq)
ZONES_DATA = {
    "tetouan": {
        "id": "tetouan",
        "nom": "Tétouan",
        "titre": "Hub Métropolitain & Centre Principal d'Audit",
        "description": "Centre névralgique de nos opérations dans le Nord. Tétouan accueille nos 2 centres d'inspection principaux équipés pour les diagnostics électroniques et mécaniques avancés.",
        "garages_count": 4,
        "controles_realises": 128,
        "garages": [
            {"nom": "Garage Atlas Performance", "quartier": "Zone Industrielle Route de Martil", "tel": "+212 5 39 96 12 34", "specialite": "Diagnostic électronique & Châssis"},
            {"nom": "Centre Auto Tétouan Nord", "quartier": "Avenue des FAR", "tel": "+212 5 39 70 88 90", "specialite": "Mécanique générale & Trains roulants"},
            {"nom": "Atelier Al Andalous", "quartier": "Wilaya", "tel": "+212 5 39 99 44 21", "specialite": "Carrosserie & Peinture au micromètre"}
        ]
    },
    "mdiq": {
        "id": "mdiq",
        "nom": "M'diq",
        "titre": "Antenne Côtière & Prise en Charge Rapide",
        "description": "Idéalement situé sur la rocade côtière, notre atelier partenaire de M'diq dessert les particuliers et résidents de la côte pour des audits rapides sur rendez-vous.",
        "garages_count": 2,
        "controles_realises": 46,
        "garages": [
            {"nom": "Garage Marina Auto", "quartier": "Boulevard Hassan II, M'diq", "tel": "+212 5 39 97 50 11", "specialite": "Contrôle multipoints & Relevé compteur"},
            {"nom": "Auto Rincón Services", "quartier": "Route de Cabo Negro", "tel": "+212 5 39 66 33 22", "specialite": "Freinage & Sécurité active"}
        ]
    },
    "fnideq": {
        "id": "fnideq",
        "nom": "Fnideq",
        "titre": "Pôle Frontalier & Contrôle de Conformité",
        "description": "Station stratégique assurant l'audit des véhicules de la zone frontalière, vérification approfondie des papiers, carte grise et détection de modifications structurelles.",
        "garages_count": 2,
        "controles_realises": 39,
        "garages": [
            {"nom": "Garage Bab Sebta Certif", "quartier": "Avenue Mohammed V, Fnideq", "tel": "+212 5 39 98 10 05", "specialite": "Vérification VIN & Non-gage"},
            {"nom": "Détroit Auto Contrôle", "quartier": "Entrée Sud Fnideq", "tel": "+212 5 39 98 44 12", "specialite": "Moteur & Boîte de vitesses"}
        ]
    }
}

# Les 5 grandes étapes et les 42 points de contrôle
OPERATIONS_DATA = [
    {
        "etape": 1,
        "nom": "Identification & Conformité Administrative",
        "court": "Identification",
        "icon": "fact_check",
        "badge": "Légalité & Traçabilité",
        "description": "Vérification physique et documentaire minutieuse avant toute acceptation du véhicule sur le réseau.",
        "points": [
            "Concordance rigoureuse du numéro de châssis (VIN) gravé sur carrosserie et plaque constructeur",
            "Vérification de la carte grise originale au nom exact du vendeur",
            "Certificat de situation administrative (absence totale de gage ou d'opposition judiciaire)",
            "Conformité du dernier procès-verbal de contrôle technique périodique marocain"
        ]
    },
    {
        "etape": 2,
        "nom": "Relevé Kilométrique Certifié & Détection Fraude",
        "court": "Kilométrage",
        "icon": "speed",
        "badge": "Anti-Trafic Compteur",
        "description": "Chaque relevé est scellé numériquement et comparé à notre registre central historique.",
        "points": [
            "Prise de cliché photographique haute résolution du compteur sous éclairage contrôlé",
            "Extraction des données kilométriques mémorisées dans le calculateur moteur (ECU/BSI)",
            "Comparaison automatique avec l'historique national et passages antérieurs en garage",
            "Génération d'une alerte rouge bloquante immédiate si anomalie ou recul détecté"
        ]
    },
    {
        "etape": 3,
        "nom": "Bilan Mécanique, Moteur & Organes Vitales",
        "court": "Mécanique",
        "icon": "engineering",
        "badge": "Performance & Fiabilité",
        "description": "Inspection approfondie des éléments de propulsion, transmission et électronique.",
        "points": [
            "Comportement moteur : démarrage à froid, ralenti, absence de fumées anormales et bruits parasites",
            "Contrôle des niveaux, étanchéité et absence de fuites (huile moteur, liquide de refroidissement, frein)",
            "Embrayage et boîte de vitesses : passage fluide de tous les rapports, absence de patinage",
            "Circuit de charge, alternateur, état de la batterie et test électronique via valise OBD"
        ]
    },
    {
        "etape": 4,
        "nom": "Audit Sécurité Active, Châssis & Liaison au Sol",
        "court": "Sécurité",
        "icon": "health_and_safety",
        "badge": "Sécurité 100%",
        "description": "Garantir un comportement routier sain et le parfait état des organes de sécurité.",
        "points": [
            "Système de freinage : usure plaquettes, épaisseur des disques, étanchéité des flexibles",
            "Trains roulants, amortisseurs, rotules de direction, silentblocs et roulements",
            "Pneumatiques : profondeur de sculpture (témoins d'usure), régularité d'usure et date DOT",
            "Éclairage complet (phares, feux stop, clignotants) et visibilité (vitrages, essuie-glaces)"
        ]
    },
    {
        "etape": 5,
        "nom": "Examen Carrosserie, Détection Accidents & Passeport",
        "court": "Carrosserie",
        "icon": "verified",
        "badge": "Transparence Totale",
        "description": "Mesure de l'épaisseur de peinture et délivrance du Passeport Numérique infalsifiable.",
        "points": [
            "Test micrométrique de peinture : détection des zones mastiquées ou repeintes suite à un choc",
            "Contrôle des longerons, soubassements et alignements d'ouvrants (absence de passage au marbre)",
            "Génération du Passeport Numérique Automobile CarFolio avec historique consultable",
            "Attribution du QR Code d'authenticité et du label officiel 'Vérifiée par CarFolio'"
        ]
    }
]


# Équipe CarFolio & Données Statut Juridique SARL (Simulation académique)
TEAM_DATA = [
    {"num": "01", "nom": "Tamou Hmamid", "part": "20 %", "apport": "10 000 DH", "role": "Co-fondatrice · Stratégie & Opérations", "color": "#0a1e38", "phone": "0617937534"},
    {"num": "02", "nom": "Nada Jabri", "part": "20 %", "apport": "10 000 DH", "role": "Co-fondatrice · Partenariats Garages", "color": "#2563eb", "phone": "0645069542"},
    {"num": "03", "nom": "Nour Mamoune", "part": "20 %", "apport": "10 000 DH", "role": "Co-fondatrice · Expérience & Qualité", "color": "#ff9f1c", "phone": ""},
    {"num": "04", "nom": "Abderrahmane Ouriach", "part": "20 %", "apport": "10 000 DH", "role": "Co-fondateur · Plateforme IA & 3D", "color": "#1e40af"},
    {"num": "05", "nom": "Ilyas Lamkadmi", "part": "20 %", "apport": "10 000 DH", "role": "Co-fondateur · Passeport & Data", "color": "#38bdf8"},
]

SARL_DATA = {
    "denomination": "CarFolio SARL",
    "forme": "SARL",
    "associes": 5,
    "capital": "50 000 DH",
    "apport_unitaire": "10 000 DH",
    "part_unitaire": "20 %",
    "gerance": "Gérance unique",
    "cadre": "Simulation académique · Entrepreneuriat & Digitalisation",
}

# Marques automobiles (logos à déposer dans static/img/brands/<id>.png)
BRANDS_DATA = [
    {"id": "dacia", "nom": "Dacia", "logo": "img/brands/dacia.png"},
    {"id": "renault", "nom": "Renault", "logo": "img/brands/renault.png"},
    {"id": "peugeot", "nom": "Peugeot", "logo": "img/brands/peugeot.png"},
    {"id": "volkswagen", "nom": "Volkswagen", "logo": "img/brands/volkswagen.png"},
    {"id": "hyundai", "nom": "Hyundai", "logo": "img/brands/hyundai.png"},
    {"id": "kia", "nom": "Kia", "logo": "img/brands/kia.png"},
    {"id": "toyota", "nom": "Toyota", "logo": "img/brands/toyota.png"},
    {"id": "mercedes", "nom": "Mercedes-Benz", "logo": "img/brands/mercedes.png"},
    {"id": "bmw", "nom": "BMW", "logo": "img/brands/bmw.png"},
    {"id": "fiat", "nom": "Fiat", "logo": "img/brands/fiat.png"},
]

# Véhicules d'occasion certifiés (Données de démonstration CarFolio)
SALE_VEHICLES_DATA = [
    {
        "id": "sale-1",
        "marque": "Dacia",
        "modele": "Duster Prestige",
        "annee": 2022,
        "prix": 148000,
        "kilometrage": 42000,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "SUV",
        "usages": ["famille", "voyage", "ville"],
        "economique": True,
        "places": 5,
        "consommation": "4.8 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "SUV familial sobre et polyvalent, idéal pour les trajets urbains à Tétouan et les escapades sur la côte.",
    },
    {
        "id": "sale-2",
        "marque": "Renault",
        "modele": "Clio 5 Intens",
        "annee": 2021,
        "prix": 124000,
        "kilometrage": 38500,
        "motorisation": "Diesel",
        "transmission": "Manuelle",
        "ville": "M'diq",
        "type_vehicule": "Citadine",
        "usages": ["ville", "travail"],
        "economique": True,
        "places": 5,
        "consommation": "4.1 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "Citadine agile et très économique, parfaite pour les déplacements quotidiens entre M'diq et Tétouan.",
    },
    {
        "id": "sale-3",
        "marque": "Peugeot",
        "modele": "3008 GT Line",
        "annee": 2021,
        "prix": 215000,
        "kilometrage": 54000,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "SUV",
        "usages": ["famille", "voyage", "travail"],
        "economique": False,
        "places": 5,
        "consommation": "5.2 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "SUV premium avec boîte automatique EAT8, grand coffre et confort autoroutier remarquable.",
    },
    {
        "id": "sale-4",
        "marque": "Volkswagen",
        "modele": "Golf 8 Life",
        "annee": 2022,
        "prix": 229000,
        "kilometrage": 31000,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "Fnideq",
        "type_vehicule": "Compacte",
        "usages": ["travail", "voyage", "ville"],
        "economique": True,
        "places": 5,
        "consommation": "4.5 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "Compacte allemande moderne avec boîte DSG, finition soignée et faible consommation sur route.",
    },
    {
        "id": "sale-5",
        "marque": "Hyundai",
        "modele": "Tucson Executive",
        "annee": 2020,
        "prix": 189000,
        "kilometrage": 62000,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "SUV",
        "usages": ["famille", "voyage"],
        "economique": False,
        "places": 5,
        "consommation": "5.4 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "SUV spacieux et fiable pour la famille, doté d'équipements de sécurité complets.",
    },
    {
        "id": "sale-6",
        "marque": "Toyota",
        "modele": "Corolla Hybride",
        "annee": 2022,
        "prix": 195000,
        "kilometrage": 29000,
        "motorisation": "Hybride",
        "transmission": "Automatique",
        "ville": "M'diq",
        "type_vehicule": "Berline",
        "usages": ["ville", "famille", "travail"],
        "economique": True,
        "places": 5,
        "consommation": "3.6 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "Berline hybride ultra-économique en ville, silencieuse et reconnue pour sa fiabilité.",
    },
    {
        "id": "sale-7",
        "marque": "Kia",
        "modele": "Picanto GT Line",
        "annee": 2023,
        "prix": 118000,
        "kilometrage": 18000,
        "motorisation": "Essence",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "Citadine",
        "usages": ["ville", "travail"],
        "economique": True,
        "places": 4,
        "consommation": "4.9 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "Citadine automatique facile à garer, idéale pour la circulation urbaine.",
    },
    {
        "id": "sale-8",
        "marque": "Mercedes-Benz",
        "modele": "Classe A 180d",
        "annee": 2021,
        "prix": 275000,
        "kilometrage": 45000,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "Fnideq",
        "type_vehicule": "Compacte",
        "usages": ["travail", "voyage"],
        "economique": True,
        "places": 5,
        "consommation": "4.4 L/100km",
        "badge": "Vérifiée 42 points · Prototype",
        "description": "Compacte premium alliant confort, image statutaire et sobriété sur longs trajets.",
    },
]

# Véhicules de location (Prototype — CarFolio agit uniquement comme intermédiaire, sans flotte propre)
RENTAL_VEHICLES_DATA = [
    {
        "id": "loc-1",
        "marque": "Dacia",
        "modele": "Sandero Stepway",
        "annee": 2024,
        "prix_jour": 280,
        "motorisation": "Diesel",
        "transmission": "Manuelle",
        "ville": "Tétouan",
        "type_vehicule": "Citadine",
        "usages": ["ville", "travail"],
        "economique": True,
        "places": 5,
        "consommation": "4.3 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Agence Nord Mobility (Partenaire Prototype)",
            "ville": "Tétouan",
            "adresse": "Avenue des FAR, Tétouan",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "Citadine surélevée économique, idéale pour vos déplacements à Tétouan et ses environs.",
    },
    {
        "id": "loc-2",
        "marque": "Renault",
        "modele": "Clio 5 Automatique",
        "annee": 2024,
        "prix_jour": 340,
        "motorisation": "Essence",
        "transmission": "Automatique",
        "ville": "M'diq",
        "type_vehicule": "Citadine",
        "usages": ["ville", "voyage"],
        "economique": True,
        "places": 5,
        "consommation": "5.0 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Littoral Rent Car (Partenaire Prototype)",
            "ville": "M'diq",
            "adresse": "Boulevard Hassan II, M'diq",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "Conduite fluide en boîte automatique, parfaite pour longer la côte entre M'diq et Cabo Negro.",
    },
    {
        "id": "loc-3",
        "marque": "Hyundai",
        "modele": "Tucson Hybrid",
        "annee": 2024,
        "prix_jour": 650,
        "motorisation": "Hybride",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "SUV",
        "usages": ["famille", "voyage"],
        "economique": True,
        "places": 5,
        "consommation": "5.1 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Rif Prestige Location (Partenaire Prototype)",
            "ville": "Tétouan",
            "adresse": "Route de Martil, Tétouan",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "SUV familial spacieux et confortable pour les longs trajets en famille.",
    },
    {
        "id": "loc-4",
        "marque": "Peugeot",
        "modele": "208 Allure",
        "annee": 2023,
        "prix_jour": 310,
        "motorisation": "Diesel",
        "transmission": "Manuelle",
        "ville": "Fnideq",
        "type_vehicule": "Citadine",
        "usages": ["ville", "travail"],
        "economique": True,
        "places": 5,
        "consommation": "4.0 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Détroit Auto Rent (Partenaire Prototype)",
            "ville": "Fnideq",
            "adresse": "Avenue Mohammed V, Fnideq",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "Citadine moderne et sobre, adaptée aux déplacements professionnels dans la zone de Fnideq.",
    },
    {
        "id": "loc-5",
        "marque": "Volkswagen",
        "modele": "T-Roc DSG",
        "annee": 2024,
        "prix_jour": 550,
        "motorisation": "Diesel",
        "transmission": "Automatique",
        "ville": "M'diq",
        "type_vehicule": "SUV",
        "usages": ["famille", "voyage", "travail"],
        "economique": False,
        "places": 5,
        "consommation": "4.9 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Littoral Rent Car (Partenaire Prototype)",
            "ville": "M'diq",
            "adresse": "Boulevard Hassan II, M'diq",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "SUV compact dynamique avec boîte DSG, idéal pour les séjours côtiers.",
    },
    {
        "id": "loc-6",
        "marque": "Fiat",
        "modele": "500 Dolcevita",
        "annee": 2023,
        "prix_jour": 290,
        "motorisation": "Essence",
        "transmission": "Automatique",
        "ville": "Tétouan",
        "type_vehicule": "Citadine",
        "usages": ["ville"],
        "economique": True,
        "places": 4,
        "consommation": "4.7 L/100km",
        "disponibilite": "Bientôt disponible (Prototype)",
        "agence": {
            "nom": "Agence Nord Mobility (Partenaire Prototype)",
            "ville": "Tétouan",
            "adresse": "Avenue des FAR, Tétouan",
            "note": "Agence partenaire simulée pour démonstration",
        },
        "description": "Icône urbaine compacte et automatique, très pratique en centre-ville.",
    },
]


def parse_ai_query(query_text):
    """Extrait les critères structurés d'une requête en langage naturel."""
    q = (query_text or "").lower()
    extracted = {}

    if "location" in q or "louer" in q or "jour" in q:
        extracted["mode"] = "location"
    elif "achat" in q or "acheter" in q or "occasion" in q:
        extracted["mode"] = "achat"

    if "automatique" in q or "auto" in q or "dsg" in q:
        extracted["transmission"] = "Automatique"
    elif "manuelle" in q or "manuel" in q:
        extracted["transmission"] = "Manuelle"

    if "diesel" in q or "gazole" in q:
        extracted["motorisation"] = "Diesel"
    elif "hybride" in q or "hybrid" in q:
        extracted["motorisation"] = "Hybride"
    elif "essence" in q:
        extracted["motorisation"] = "Essence"

    if "économique" in q or "economique" in q or "sobre" in q:
        extracted["economique"] = True

    if "famille" in q or "familiale" in q:
        extracted["usage"] = "famille"
    elif "voyage" in q or "route" in q:
        extracted["usage"] = "voyage"
    elif "travail" in q or "pro" in q:
        extracted["usage"] = "travail"
    elif "ville" in q or "urbain" in q:
        extracted["usage"] = "ville"

    if "suv" in q or "4x4" in q:
        extracted["type_vehicule"] = "SUV"
    elif "citadine" in q or "petite" in q:
        extracted["type_vehicule"] = "Citadine"
    elif "berline" in q:
        extracted["type_vehicule"] = "Berline"
    elif "compacte" in q:
        extracted["type_vehicule"] = "Compacte"

    for ville in ("tétouan", "tetouan", "m'diq", "mdiq", "fnideq"):
        if ville in q:
            if "tet" in ville or "tét" in ville:
                extracted["ville"] = "Tétouan"
            elif "mdiq" in ville or "m'diq" in ville:
                extracted["ville"] = "M'diq"
            else:
                extracted["ville"] = "Fnideq"
            break

    # Extraction du budget (ex: "150 000 DH" ou "150000" ou "400 DH")
    numbers = re.findall(r"\d[\d\s]{1,8}", q)
    for num_str in numbers:
        clean_num = int(re.sub(r"\s+", "", num_str))
        if clean_num >= 100:
            extracted["budget"] = clean_num
            break

    return extracted


def recommend_vehicles(
    mode="achat",
    query_text="",
    budget=None,
    marque="",
    modele="",
    km_max=None,
    motorisation="",
    transmission="",
    ville="",
    type_vehicule="",
    usage="",
):
    """Moteur de recommandation déterministe basé sur les critères et le texte naturel."""
    parsed = parse_ai_query(query_text)
    effective_mode = mode or parsed.get("mode", "achat")
    effective_transmission = transmission or parsed.get("transmission", "")
    effective_motorisation = motorisation or parsed.get("motorisation", "")
    effective_ville = ville or parsed.get("ville", "")
    effective_type = type_vehicule or parsed.get("type_vehicule", "")
    effective_usage = usage or parsed.get("usage", "")
    effective_budget = budget if budget is not None else parsed.get("budget")
    want_economique = parsed.get("economique", False)

    dataset = RENTAL_VEHICLES_DATA if effective_mode == "location" else SALE_VEHICLES_DATA
    results = []

    for v in dataset:
        score = 50
        reasons = []

        if marque and v["marque"].lower() == marque.lower():
            score += 15
            reasons.append(f"Correspond à la marque {v['marque']}")
        if modele and modele.lower() in v["modele"].lower():
            score += 15
            reasons.append(f"Modèle {v['modele']} ciblé")

        if effective_transmission:
            if v["transmission"].lower() == effective_transmission.lower():
                score += 12
                reasons.append(f"Boîte {v['transmission'].lower()} demandée")
            else:
                score -= 15

        if effective_motorisation:
            if v["motorisation"].lower() == effective_motorisation.lower():
                score += 10
                reasons.append(f"Motorisation {v['motorisation']}")
            else:
                score -= 10

        if effective_ville:
            if v["ville"].lower() == effective_ville.lower():
                score += 10
                reasons.append(f"Disponible à {v['ville']}")
            else:
                score -= 5

        if effective_type:
            if v["type_vehicule"].lower() == effective_type.lower():
                score += 10
                reasons.append(f"Format {v['type_vehicule']}")
            else:
                score -= 8

        if effective_usage:
            if effective_usage.lower() in [u.lower() for u in v["usages"]]:
                score += 10
                reasons.append(f"Adaptée à un usage {effective_usage.lower()}")

        if want_economique and v.get("economique"):
            score += 8
            reasons.append(f"Consommation maîtrisée ({v['consommation']})")

        price_val = v["prix_jour"] if effective_mode == "location" else v["prix"]
        if effective_budget:
            if price_val <= effective_budget:
                score += 15
                unit = "DH/jour" if effective_mode == "location" else "DH"
                reasons.append(f"Dans votre budget ({price_val:,} {unit})".replace(",", " "))
            elif price_val <= effective_budget * 1.15:
                score += 2
                reasons.append("Légèrement au-dessus du budget mais très proche")
            else:
                score -= 20

        if effective_mode == "achat" and km_max:
            if v["kilometrage"] <= km_max:
                score += 10
                reasons.append(f"Kilométrage certifié ({v['kilometrage']:,} km)".replace(",", " "))
            else:
                score -= 15

        compatibility = max(35, min(98, score))
        if not reasons:
            reasons.append(f"Profil équilibré ({v['type_vehicule']} {v['motorisation']})")

        results.append({
            "vehicule": v,
            "compatibility": compatibility,
            "reasons": reasons[:3],
            "mode": effective_mode,
        })

    results.sort(key=lambda item: item["compatibility"], reverse=True)
    return results, effective_mode, parsed


@app.route("/")
def index():
    """Page d'accueil complète de présentation."""
    return render_template(
        "index.html",
        zones=ZONES_DATA,
        operations=OPERATIONS_DATA,
        team=TEAM_DATA,
        sarl=SARL_DATA,
        brands=BRANDS_DATA,
    )


@app.route("/a-propos")
def a_propos():
    """Page dédiée À Propos."""
    total_controles = sum(z["controles_realises"] for z in ZONES_DATA.values())
    total_garages = sum(z["garages_count"] for z in ZONES_DATA.values())
    return render_template(
        "a_propos.html",
        zones=ZONES_DATA,
        total_controles=total_controles,
        total_garages=total_garages,
        team=TEAM_DATA,
        sarl=SARL_DATA,
    )


@app.route("/operations")
def operations():
    """Page dédiée au protocole d'inspection complet."""
    return render_template("operations.html", operations=OPERATIONS_DATA)


@app.route("/zones")
def zones():
    """Page dédiée à la couverture régionale : Tétouan - M'diq - Fnideq."""
    return render_template("zones.html", zones=ZONES_DATA)


@app.route("/contact", methods=("GET", "POST"))
def contact():
    """Page dédiée Contact & Réseaux Sociaux."""
    if request.method == "POST":
        nom = request.form.get("nom", "").strip()
        email = request.form.get("email", "").strip()
        sujet = request.form.get("sujet", "").strip()
        message = request.form.get("message", "").strip()
        if not nom or not email or not message:
            flash("Veuillez remplir tous les champs obligatoires.", "danger")
        else:
            flash(f"Merci {nom} ! Votre message a été transmis à l'équipe CarFolio. Nous vous répondrons sous 24h.", "success")
            return redirect(url_for("contact"))
    return render_template("contact.html", team=TEAM_DATA[:3])


@app.route("/location")
def location():
    """Espace Location Automobile (Prototype — CarFolio intermédiaire sans flotte propre)."""
    ville = request.args.get("ville", "").strip()
    date_depart = request.args.get("date_depart", "").strip()
    date_retour = request.args.get("date_retour", "").strip()
    marque = request.args.get("marque", "").strip()
    modele = request.args.get("modele", "").strip()
    budget_jour = request.args.get("budget_jour", "").strip()
    motorisation = request.args.get("motorisation", "").strip()
    transmission = request.args.get("transmission", "").strip()

    duree_jours = 1
    if date_depart and date_retour:
        try:
            d1 = datetime.strptime(date_depart, "%Y-%m-%d")
            d2 = datetime.strptime(date_retour, "%Y-%m-%d")
            diff = (d2 - d1).days
            if diff > 0:
                duree_jours = diff
        except ValueError:
            pass

    budget_val = int(budget_jour) if budget_jour.isdigit() else None

    filtered = []
    for v in RENTAL_VEHICLES_DATA:
        if ville and v["ville"].lower() != ville.lower():
            continue
        if marque and v["marque"].lower() != marque.lower():
            continue
        if modele and modele.lower() not in v["modele"].lower():
            continue
        if budget_val and v["prix_jour"] > budget_val:
            continue
        if motorisation and v["motorisation"].lower() != motorisation.lower():
            continue
        if transmission and v["transmission"].lower() != transmission.lower():
            continue
        filtered.append(v)

    marques_dispo = sorted({v["marque"] for v in RENTAL_VEHICLES_DATA})
    return render_template(
        "location.html",
        vehicules=filtered,
        brands=BRANDS_DATA,
        marques_dispo=marques_dispo,
        duree_jours=duree_jours,
        filters={
            "ville": ville,
            "date_depart": date_depart,
            "date_retour": date_retour,
            "marque": marque,
            "modele": modele,
            "budget_jour": budget_jour,
            "motorisation": motorisation,
            "transmission": transmission,
        },
    )


@app.route("/location/<vehicule_id>", methods=("GET", "POST"))
def location_detail(vehicule_id):
    """Page détaillée d'un véhicule de location (Prototype)."""
    vehicule = next((v for v in RENTAL_VEHICLES_DATA if v["id"] == vehicule_id), None)
    if not vehicule:
        flash("Véhicule de location introuvable.", "danger")
        return redirect(url_for("location"))

    date_depart = request.values.get("date_depart", "").strip()
    date_retour = request.values.get("date_retour", "").strip()
    duree_jours = 3
    if date_depart and date_retour:
        try:
            d1 = datetime.strptime(date_depart, "%Y-%m-%d")
            d2 = datetime.strptime(date_retour, "%Y-%m-%d")
            diff = (d2 - d1).days
            if diff > 0:
                duree_jours = diff
        except ValueError:
            pass

    if request.method == "POST":
        nom = request.form.get("nom", "").strip()
        telephone = request.form.get("telephone", "").strip()
        if not nom or not telephone:
            flash("Veuillez renseigner votre nom et votre téléphone.", "danger")
        else:
            flash(
                f"Demande prototype enregistrée pour {vehicule['marque']} {vehicule['modele']} ({duree_jours} jours). "
                "Note : le service de location CarFolio est en cours de déploiement (aucune réservation réelle confirmée).",
                "success",
            )
            return redirect(url_for("location_detail", vehicule_id=vehicule_id))

    prix_total = vehicule["prix_jour"] * duree_jours
    return render_template(
        "location_detail.html",
        vehicule=vehicule,
        duree_jours=duree_jours,
        prix_total=prix_total,
        date_depart=date_depart,
        date_retour=date_retour,
    )


@app.route("/recherche-ai", methods=("GET", "POST"))
def recherche_ai():
    """Recherche intelligente CarFolio AI (moteur de recommandation par critères)."""
    params = request.form if request.method == "POST" else request.args
    query_text = params.get("q", "").strip()
    mode = params.get("mode", "achat").strip() or "achat"
    budget_raw = params.get("budget", "").strip()
    marque = params.get("marque", "").strip()
    modele = params.get("modele", "").strip()
    km_max_raw = params.get("km_max", "").strip()
    motorisation = params.get("motorisation", "").strip()
    transmission = params.get("transmission", "").strip()
    ville = params.get("ville", "").strip()
    type_vehicule = params.get("type_vehicule", "").strip()
    usage = params.get("usage", "").strip()

    budget_val = int(budget_raw) if budget_raw.isdigit() else None
    km_max_val = int(km_max_raw) if km_max_raw.isdigit() else None

    results, effective_mode, parsed_hints = recommend_vehicles(
        mode=mode,
        query_text=query_text,
        budget=budget_val,
        marque=marque,
        modele=modele,
        km_max=km_max_val,
        motorisation=motorisation,
        transmission=transmission,
        ville=ville,
        type_vehicule=type_vehicule,
        usage=usage,
    )

    suggestions = [
        "Je cherche une voiture automatique, économique, familiale, avec un budget maximum de 150 000 DH.",
        "SUV diesel automatique pour voyage en famille à Tétouan",
        "Location citadine automatique économique à M'diq moins de 350 DH",
    ]

    return render_template(
        "recherche_ai.html",
        results=results,
        effective_mode=effective_mode,
        parsed_hints=parsed_hints,
        brands=BRANDS_DATA,
        suggestions=suggestions,
        criteria={
            "q": query_text,
            "mode": effective_mode,
            "budget": budget_raw,
            "marque": marque,
            "modele": modele,
            "km_max": km_max_raw,
            "motorisation": motorisation,
            "transmission": transmission,
            "ville": ville,
            "type_vehicule": type_vehicule,
            "usage": usage,
        },
    )


if __name__ == "__main__":
    # Site vitrine indépendant : port dédié (le marketplace carfolio-proto reste sur 5000)
    app.run(port=int(os.environ.get("PORT", "5001")), debug=True)
