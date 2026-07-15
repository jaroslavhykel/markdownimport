Jsi seniorní vývojář PHP a specialista na DokuWiki pluginy. Proveď stručnou analýzu repozitáře malého pluginu, který importuje Markdown a převádí jej do DokuWiki syntaxe. Vytvoř přehled, který umožní rychlé pokračování ve vývoji.

## Cíl

Vytvořit krátkou technickou dokumentaci pro dalšího vývojáře nebo AI bez předchozího kontextu.

Analyzuj pouze skutečný obsah repozitáře. Nejistoty jasně označ.

## Postup analýzy

1. Projdi strukturu repozitáře.
2. Urči typ pluginu (např. syntax, action, helper).
3. Zaměř se hlavně na:

   * `plugin.info.txt`
   * hlavní PHP soubory (`syntax.php`, `action.php`, `helper.php`)
   * případné `README`
4. Najdi nedokončené části (`TODO`, `FIXME`, prázdné metody).
5. Zkontroluj základní kompatibilitu s DokuWiki a PHP.
6. Identifikuj zjevné chyby nebo rizika.

## Výstup

Vytvoř nebo aktualizuj soubor:

`PROJECT_STATE.md`

Použij tuto zjednodušenou strukturu:

# Stav projektu

## 1. Identifikace

* název pluginu
* účel (import Markdown → DokuWiki)
* verze (pokud je uvedena)
* autor (pokud je uveden)

## 2. Shrnutí

Krátce popiš:

* co plugin dělá
* jak se používá
* co funguje
* co je nedokončené nebo problematické

## 3. Architektura

Popiš hlavní části pluginu a jejich roli.

Přidej jednoduchý diagram:

```text
Markdown vstup
  -> parser / převod
     -> DokuWiki syntaxe
```

## 4. Důležité soubory

| Soubor | Účel |
| ------ | ---- |

## 5. Funkce

Seznam hlavních funkcí:

* popis
* kde jsou implementovány
* stav (`HOTOVO`, `ČÁSTEČNĚ`, `ROZPRACOVÁNO`)

## 6. Rozpracované části

* kde se nachází
* co chybí
* doporučený další krok

## 7. Chyby a problémy

Stručně:

* kde
* co se děje
* návrh opravy

## 8. Kompatibilita

* PHP verze (odhad nebo zjištění)
* kompatibilita s DokuWiki

## 9. Testování

* existují testy?
* jak plugin ověřit ručně

## 10. Vytvoření instalačního ZIP balíčku

Popiš postup vytvoření distribučního ZIP souboru pluginu:

* ověř, že repozitář obsahuje všechny potřebné soubory (`plugin.info.txt`, PHP soubory, `lang/`, `conf/`, případně `README`)
* pokud existuje build skript nebo CI, popiš jeho použití

## 11. Další kroky

Krátký seznam priorit:

* opravy chyb
* dokončení převodu Markdown → DokuWiki
* testování

## 12. Kontext pro pokračování

Blok:

`PROMPT PRO POKRAČOVÁNÍ`

Obsah:

* co plugin dělá
* aktuální stav
* nejbližší úkol
* které soubory projít jako první

## Pravidla

* Neměň kód.
* Nevytvářej commity.
* Nevymýšlej si chybějící informace.
* Uváděj konkrétní soubory.
* Pokud něco nelze ověřit, napiš to.

Na závěr vypiš krátké shrnutí:

1. kde je `PROJECT_STATE.md`
2. stav projektu jednou větou
3. hlavní problém
4. doporučený další krok
