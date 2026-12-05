"""Parcours de bout en bout dans un vrai navigateur (Chromium) à 390 px (mobile) et 1280 px (bureau).

Prérequis : API (npm run dev:server) et client (npm run dev:client) démarrés, base seedée (npm run setup),
et   pip install playwright && playwright install chromium
Usage : python docs/e2e-parcours.py [dossier_de_captures]
Le parcours crée une publication et un message de test (relancer le seed pour repartir à neuf).
"""
from playwright.sync_api import sync_playwright
import json, os, sys

SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'captures'
os.makedirs(SHOTS, exist_ok=True)

BASE = 'http://127.0.0.1:5173'
errors = []

def run(p, name, viewport, mobile):
    b = p.chromium.launch()
    ctx = b.new_context(viewport=viewport, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile, locale='fr-CA')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append((name, m.type, m.text)) if m.type in ('error',) else None)
    page.on('pageerror', lambda e: errors.append((name, 'pageerror', str(e))))
    page.on('response', lambda r: errors.append((name, 'http', f'{r.status} {r.url}')) if r.status >= 400 and r.status != 401 else None)

    page.goto(BASE + '/')
    page.wait_for_url('**/connexion')
    page.screenshot(path=f'{SHOTS}/{name}-1-login.png')

    # mauvaise validation puis connexion réelle
    page.get_by_role('button', name='Se connecter').click()
    page.screenshot(path=f'{SHOTS}/{name}-1b-login-errors.png')
    page.get_by_label('Courriel UQO').fill('demo@uqo.ca')
    page.get_by_label('Mot de passe', exact=True).fill('demo1234')
    page.get_by_role('button', name='Se connecter').click()
    page.wait_for_selector('text=Bonjour')
    page.wait_for_selector('article')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{SHOTS}/{name}-2-feed.png')
    if not mobile:
        page.screenshot(path=f'{SHOTS}/{name}-2-feed-full.png', full_page=True)

    # filtre par type + recherche
    page.get_by_role('button', name='Logements').click()
    page.wait_for_timeout(600)
    n = page.locator('article').count()
    print(name, 'articles logement:', n)
    page.screenshot(path=f'{SHOTS}/{name}-3-filter.png')
    page.get_by_role('button', name='Tout', exact=True).click()

    # filtres avancés
    page.get_by_role('button', name='Filtres avancés').click()
    page.get_by_label('Prix maximum ($)').fill('700')
    page.wait_for_timeout(700)
    page.screenshot(path=f'{SHOTS}/{name}-3b-adv.png')
    page.goto(BASE + '/')

    # détail
    page.wait_for_selector('article')
    page.locator('article h2 a').first.click()
    page.wait_for_selector('h1')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{SHOTS}/{name}-4-detail.png')

    # like (micro-interaction)
    page.get_by_role('button', name="J'aime").first.click()
    page.wait_for_timeout(400)

    # assistant
    page.goto(BASE + '/assistant')
    page.get_by_text('Je cherche un logement à moins de 700 $').click()
    page.wait_for_selector('ol li')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{SHOTS}/{name}-5-assistant.png')

    # messages
    page.goto(BASE + '/messages')
    page.get_by_role('heading', name='Messages', exact=True).wait_for()
    page.wait_for_timeout(700)
    page.screenshot(path=f'{SHOTS}/{name}-6-messages.png')
    page.locator('a[href^="/messages/"]').first.click()
    page.wait_for_selector('textarea#message')
    page.get_by_label('Ton message').fill('Parfait, jeudi me convient. Merci !')
    page.get_by_role('button', name='Envoyer').click()
    page.get_by_text('Parfait, jeudi me convient. Merci !', exact=True).first.wait_for()
    page.wait_for_timeout(400)
    page.screenshot(path=f'{SHOTS}/{name}-7-chat.png')

    # publier
    page.goto(BASE + '/publier')
    page.get_by_text('Logement', exact=True).first.click()
    page.get_by_label('Titre').fill('Chambre lumineuse près de l’UQO')
    page.get_by_label('Description').fill('Une chambre de test, lumineuse et calme, près du campus.')
    page.get_by_label('Loyer mensuel ($) *').fill('600')
    page.get_by_label('Quartier / secteur *').fill('Hull')
    page.screenshot(path=f'{SHOTS}/{name}-8-publier.png')
    page.get_by_role('button', name='Publier', exact=True).click()
    page.wait_for_url('**/publications/*')
    page.wait_for_selector('h1:has-text("Chambre lumineuse")')
    page.screenshot(path=f'{SHOTS}/{name}-9-created.png')

    # profil
    page.goto(BASE + '/profil')
    page.wait_for_selector('text=Mes publications')
    page.wait_for_timeout(500)
    page.screenshot(path=f'{SHOTS}/{name}-10-profile.png')

    # débordement horizontal ?
    overflow = page.evaluate('document.documentElement.scrollWidth > document.documentElement.clientWidth')
    print(name, 'débordement horizontal:', overflow)
    b.close()

with sync_playwright() as p:
    run(p, 'mobile', {'width': 390, 'height': 844}, True)
    run(p, 'desktop', {'width': 1280, 'height': 800}, False)

print('ERREURS:', json.dumps(errors, ensure_ascii=False, indent=1) if errors else 'aucune')
