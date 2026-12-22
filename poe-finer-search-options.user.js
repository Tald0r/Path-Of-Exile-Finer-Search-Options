// ==UserScript==
// @name         Poe trade finer-search-options
// @namespace    http://tampermonkey.net/
// @version      3.3.6
// @updateURL    https://raw.githubusercontent.com/Tald0r/Path-Of-Exile-Finer-Search-Options/master/poe-finer-search-options.user.js
// @downloadURL  https://raw.githubusercontent.com/Tald0r/Path-Of-Exile-Finer-Search-Options/master/poe-finer-search-options.user.js
// @description  enables finer search options in the official Path of Exile 1 and 2 trade sites, allowing filtering in/out mods directly from the current search result list
// @author       Maxime B, Taldor
// @match        https://www.pathofexile.com/trade
// @match        https://www.pathofexile.com/trade/*
// @match        https://www.pathofexile.com/trade2
// @match        https://www.pathofexile.com/trade2/*
// @match        https://pathofexile2.com/trade
// @match        https://pathofexile2.com/trade/*
// @require      https://ajax.googleapis.com/ajax/libs/jquery/3.4.1/jquery.min.js
// @license      MIT
// @grant        none
// ==/UserScript==

(function($) {
    'use strict';
    const standaloneTrade = location.hostname === 'pathofexile2.com';
    const tradeRoot = standaloneTrade ? '#app main.trade__main' : '#trade';


    //---------HTML---------//
    const scriptStyle=$(`
        <style>
            ${tradeRoot} .resultset .item-mod > .lc.l > .d,
            ${tradeRoot} .resultset .itemBoxContent > .content > div[class*="Mod"] > .lc.l > .d {
                display: inline-block;
            }
            ${tradeRoot} .finer-filter-buttons {
                display: inline-flex;
                gap: 2px;
                margin-right: 3px;
                vertical-align: top;
            }
            ${tradeRoot} .finer-filterable > .finer-filter-buttons {
                position: absolute;
                top: 0;
                right: 8px;
                margin-right: 0;
            }
            ${tradeRoot} .finer-filter-buttons > button {
                appearance: none;
                min-width: 28px;
                height: 16px;
                margin: 0;
                padding: 0 9px;
                border: 1px solid grey;
                border-radius: 0;
                box-shadow: none;
                color: white;
                font: inherit;
                line-height: 1;
                cursor: pointer;
            }
            ${tradeRoot} .finer-filter-buttons > .finer-add-filter { background: rgba(2, 93, 34, 0.75); }
            ${tradeRoot} .finer-filter-buttons > .finer-remove-filter { background: rgba(93, 2, 2, 0.75); }
            .finer-filterable { position: relative; }
            .finer-filterable:hover { background: rgba(255, 255, 255, 0.2); }
            .finer-filtered{ background-color: rgba(0, 136, 0, .25); }
            .hand{ cursor: pointer; }
            .finer-search-global-toggle-collapsed { position: absolute;    right: 5px;    top: 5px;    width: 15px;    height: 15px;    background: rgb(56, 35, 4);    cursor:pointer; }
            .upArr::before{ content:"\\25BE";    position: absolute;    font-size: 25px;    top: -10px;    left: -3px; }
            .dnArr::before{ content:"\\25B8";    position: absolute;    font-size: 25px;    top: -10px;    left: -3px; }
            #finer-search-global{ display: none;    color: #fff;    height: max-content;    width: 12em;    background: rgba(0, 0, 0, 0.75);    position: fixed;    right: 10px;    top: 50px;    z-index: 1001;    font-size:130%;    user-select:none; }
            body:has(${tradeRoot} .livesearch-btn) #finer-search-global{ display: block; }
            #finer-search-global .hidden{ display: none; }
            #finer-search-global-title{ outline: 1px solid rgb(138, 86, 9);    background-color: rgb(90, 56, 6);    width: inherit;    display: block;    text-align: center;    text-transform: capitalize;    font-size: 115%;    cursor: move; }
            .finer-global-btn{ background: rgb(15, 48, 77);    outline: solid 1px rgb(76, 76, 125);    margin-top: 10px;    padding: 1px 1px 1px 0.3em;     display: grid;    grid-gap:3px;    grid-template-areas: "mod-name mod-minus mod-plus";    grid-template-columns: auto 1em 1em;    text-transform: capitalize; }
            .finer-global-btn-pm { height: 1em;    border: 1px inset rgba(255, 255, 255, 0.445);    align-self: center;    text-align: cell;    display: flex;    justify-content: center;    align-items: center;    color: #fff;    background-color: rgb(77, 57, 14); }
            .finer-global-btn-pm.mod-name { text-align: cell;    grid-area: mod-name; }
            .finer-global-btn-pm.plus { background: rgb(29, 139, 53);     grid-area: mod-plus; }
            .finer-global-btn-pm.minus { background: rgb(139, 28, 28);    grid-area: mod-minus; }
            .finer-global-btn-pm.plus:hover, .finer-global-btn-pm.minus:hover { filter: brightness(140%); }
            .finer-search-global-toggle-collapsed:hover { filter: brightness(80%); }
            .finer-search-global-section-title { text-align: center;    display: block; }
            .finer-search-global-section + .finer-search-global-section { margin-top: 5px; }
            .finer-search-global-section { padding-top: 5px;    position: relative; }
            .finer-search-global-section + .finer-search-global-section { border-top: solid 1px; }
            #finer-live-contact {
                display: none;
                position: fixed;
                right: 10px;
                bottom: 20px;
                z-index: 1001;
                width: 220px;
                padding: 10px;
                background: rgba(0, 0, 0, .9);
                border: 1px solid rgb(138, 86, 9);
                color: #eee;
                font-size: 14px;
            }
            body:has(${tradeRoot} .livesearch-btn) #finer-live-contact { display: block; }
            #finer-live-contact .finer-live-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
            #finer-live-contact-title { flex: 1; cursor: move; user-select: none; }
            #finer-live-contact button { padding: 3px 10px; background: #522424; border: 1px solid grey; color: white; cursor: pointer; }
            #finer-live-contact button[aria-pressed="true"] { background: #185b2b; }
            #finer-live-contact label { display: block; margin-bottom: 4px; }
            #finer-live-contact select { width: 100%; padding: 4px; background: #222; color: white; border: 1px solid #777; }
            #finer-live-contact .finer-live-delays { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
            #finer-live-contact input { box-sizing: border-box; width: 100%; padding: 4px; background: #222; color: white; border: 1px solid #777; }
            #finer-live-contact-status { display: block; margin-top: 8px; }
        </style>
    `);
    const globalFiner = $(`

        <div id="finer-search-global">
            <span id="finer-search-global-title">add to filters</span>
            <div class="finer-search-global-toggle-collapsed dnArr"></div>
            <div class="finer-search-global-body hidden">
                <div class="finer-search-global-section mods">
                    <span class="finer-search-global-section-title">- Modifiers -</span>
                    <div class="finer-search-global-toggle-collapsed dnArr"></div>
                    <div class="finer-search-global-section-body hidden">
                        <div data-type="life,cold,fire,ligt" class="finer-global-btn">
                            <span class="mod-name">all res & life</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="allR" class="finer-global-btn">
                            <span class="mod-name">all resistances</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="life" class="finer-global-btn">
                            <span class="mod-name">life</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="cold" class="finer-global-btn">
                            <span class="mod-name">cold res</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="fire" class="finer-global-btn">
                            <span class="mod-name">fire res</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="ligt" class="finer-global-btn">
                            <span class="mod-name">lightning res</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus hand">+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                        <div data-type="move" class="finer-global-btn">
                            <span class="mod-name">movement speed</span>
                            <span title="increase min value by 10" class="finer-global-btn-pm plus hand" >+</span>
                            <span title="decrease min value by 10" class="finer-global-btn-pm minus hand" >-</span>
                        </div>
                    </div>
                </div>
                <div class="finer-search-global-section misc">
                    <span class="finer-search-global-section-title">- Miscanellous -</span>
                    <div class="finer-search-global-toggle-collapsed dnArr"></div>
                    <div class="finer-search-global-section-body hidden">
                        <div data-type="" class="finer-global-btn">
                            <span class="mod-name">set Buyout limit</span>
                            <span title="increase buyout maximum by 1" class="finer-global-btn-pm plus  hand">+</span>
                            <span title="decrease buyout maximum by 1" class="finer-global-btn-pm minus hand">-</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
     `);
    const buttonsSpan = $(`
        <span class="finer-filter-buttons">
            <button type="button" class="finer-add-filter" title="Include this mod" aria-label="Include this mod">+</button>
            <button type="button" class="finer-remove-filter" title="Exclude this mod" aria-label="Exclude this mod">-</button>
        </span>
    `);

    const liveContactPanel = document.createElement('section');
    liveContactPanel.id = 'finer-live-contact';
    liveContactPanel.setAttribute('aria-label', 'Live contact');
    liveContactPanel.innerHTML = [
        '<div class="finer-live-heading"><strong id="finer-live-contact-title">Live contact</strong>',
        '<button type="button" aria-label="Enable live contact" aria-pressed="false">Off</button></div>',
        '<label for="finer-live-contact-mode">New listing action</label>',
        '<select id="finer-live-contact-mode">',
        '<option value="either">Available contact button</option>',
        '<option value="whisper">Direct Whisper</option>',
        '<option value="travel">Travel to Hideout</option>',
        '</select>',
        '<div class="finer-live-delays">',
        '<label>Min delay (ms)<input name="min-delay" type="number" min="1" max="2147483647" step="1" value="1500" required></label>',
        '<label>Max delay (ms)<input name="max-delay" type="number" min="1" max="2147483647" step="1" value="2500" required></label>',
        '</div>',
        '<output id="finer-live-contact-status" aria-live="polite">Off</output>'
    ].join('');

    const modMap = {
        life: 'total_life',
        cold: 'total_cold_resistance',
        fire: 'total_fire_resistance',
        ligt: 'total_lightning_resistance',
        move: 'increased_movement_speed',
        allR: 'total_elemental_resistance'
    };

    const resultMod = '.item-mod, .itemBoxContent > .content > div[class*="Mod"]';
    const searchMod = resultMod.split(', ').map(selector => `${tradeRoot} .resultset ${selector}`).join(', ');
    const fuzzySearchInput = [
        `${tradeRoot} .search-select input.multiselect__input`,
        `${tradeRoot} .search-advanced-items .filter-group-body .filter-select-mutate input.multiselect__input`
    ].join(', ');

    const statId = mod => $(mod).children('[data-field^="stat."]').first().attr('data-field')?.slice(5);
    const createFilter = id => ({ id, value: {}, disabled: false });
    const hasStatFilter = (groups, id) => groups.some(group =>
        !group.disabled && group.filters.some(filter => !filter.disabled && filter.id === id)
    );

    let tradeApplication;
    let tradeComponentOwner;

    function getTradeApp() {
        // Modern trade keeps its stateful component behind the module's root ref.
        const vueApp = tradeApplication?.app;
        const root = vueApp?._instance ?? vueApp?._container?._vnode?.component;
        if (!standaloneTrade) return root?.refs?.app ?? window.app;

        if (tradeComponentOwner?.isUnmounted || !tradeComponentOwner?.refs?.app) {
            tradeComponentOwner = findTradeComponent(root?.subTree);
        }
        return tradeComponentOwner?.refs?.app;
    }

    function findTradeComponent(vnode) {
        const component = vnode?.component;
        const tradeApp = component?.refs?.app;
        if (tradeApp?.static_?.knownStatsFlat && tradeApp.$store) return component;

        const subtree = component?.subTree ?? vnode?.suspense?.activeBranch;
        if (subtree) return findTradeComponent(subtree);
        if (Array.isArray(vnode?.children)) {
            for (const child of vnode.children) {
                const owner = findTradeComponent(child);
                if (owner) return owner;
            }
        }
    }

    async function connectTradeApp() {
        const entryPattern = /import\(['"](https:\/\/web\.poecdn\.com\/dist\/js\/(?:trade|poe2-2)\.[\w-]+\.js)['"]\)/;
        const entry = [...document.scripts]
            .map(script => script.textContent.match(entryPattern)?.[1])
            .find(Boolean);
        if (!entry) return;
        try {
            // Importing the already-loaded entry reuses the site's application.
            tradeApplication = (await import(entry)).default;
        } catch (error) {
            console.error('[PoE Finer Search Options] Could not connect to the trade app', error);
        }
    }

    connectTradeApp();

    function changeSearch(update) {
        const app = getTradeApp();
        const button = document.querySelector(`${tradeRoot} button.search-btn`);
        const loaded = app?.loaded === true || app?.loaded?.settled;
        if (!loaded || app.state.tab !== 'search' || !button || button.disabled) return;

        try {
            if (update(app.$store, app.state)) {
                // Keep the result list in place while the user builds the next search.
                app.$store.commit('setSearchDirty');
            }
        } catch (error) {
            console.error('[PoE Finer Search Options] Could not update the trade search', error);
        }
    }

    // The trade app replaces its mount element's contents when it starts.
    $('body').append(scriptStyle, globalFiner, liveContactPanel);

    let panelDrag = null;

    function prefixFuzzySearch(event) {
        const input = event.target;
        if (event.isComposing || !input.matches?.(fuzzySearchInput)) return false;

        const term = input.value.trimStart();
        if (term === '~' && event.inputType?.startsWith('delete')) {
            input.setRangeText('', 0, input.value.length, 'end');
            return true;
        }
        if (!term || input.value.startsWith('~')) return false;

        const leadingWhitespace = input.value.length - term.length;
        input.setRangeText(term.startsWith('~') ? '' : '~', 0, leadingWhitespace, 'preserve');
        return true;
    }

    // Capture edits before the site's autocomplete reads the input value.
    document.addEventListener('input', prefixFuzzySearch, true);
    document.addEventListener('compositionend', event => {
        if (prefixFuzzySearch(event)) event.target.dispatchEvent(new Event('input', { bubbles: true }));
    }, true);

    function updateDamageAverages(mod) {
        const text = $(mod).children('.s.lc').first()[0];
        if (!text) return;
        for (const line of [...text.children]) {
            if (line.tagName !== 'SPAN') continue;
            const annotation = line.querySelector('.finer-average-damage');
            const match = line.textContent.match(/^Adds\s+(\d[\d,]*)\s+to\s+(\d[\d,]*)\s+(Physical|Fire|Cold|Lightning|Chaos)\s+Damage\b/i);
            if (!match) {
                annotation?.remove();
                continue;
            }

            const min = Number(match[1].replace(/,/g, ''));
            const max = Number(match[2].replace(/,/g, ''));
            if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
                annotation?.remove();
                continue;
            }
            const average = ((min + max) / 2).toLocaleString('en-US');
            const label = ' (' + average + ')';
            const averageSpan = annotation ?? document.createElement('span');
            averageSpan.className = 'finer-average-damage';
            averageSpan.title = 'Average ' + match[3].toLowerCase() + ' damage (' + match[1] + ' + ' + match[2] + ') / 2';
            if (averageSpan.textContent !== label) averageSpan.textContent = label;
            if (!annotation) line.append(averageSpan);
        }
    }

    // Process existing results and newly loaded or refreshed item lines locally.
    const damageObserver = new MutationObserver(records => {
        const mods = new Set();
        for (const record of records) {
            const target = record.target.nodeType === Node.ELEMENT_NODE
                ? record.target : record.target.parentElement;
            const mod = target?.closest(searchMod);
            if (mod) mods.add(mod);
            for (const node of record.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE) continue;
                if (node.matches(searchMod)) mods.add(node);
                node.querySelectorAll(searchMod).forEach(item => mods.add(item));
            }
        }
        mods.forEach(updateDamageAverages);
    });
    damageObserver.observe(document.querySelector(tradeRoot) ?? document.body, {
        subtree: true, childList: true, characterData: true
    });
    document.querySelectorAll(searchMod).forEach(updateDamageAverages);

    // Live contact uses only listings delivered by the active live search.
    const liveContactToggle = liveContactPanel.querySelector('button');
    const liveContactMode = liveContactPanel.querySelector('select');
    const liveContactStatus = liveContactPanel.querySelector('output');
    const minContactDelay = liveContactPanel.querySelector('[name="min-delay"]');
    const maxContactDelay = liveContactPanel.querySelector('[name="max-delay"]');
    const contactedListings = new Set();
    const awaitingTravelConfirmation = new Set();
    const pendingLiveListings = new Set();
    const knownLiveListings = new Set();
    let liveContactEnabled = false;
    let liveContactSession = null;
    let liveContactUnsubscribe;
    let liveContactScheduled = false;
    let liveContactClicks = 0;
    let nextContactAt = 0;
    let lastContactId;
    let liveContactTimer;

    function validContactDelays() {
        return minContactDelay.validity.valid && maxContactDelay.validity.valid &&
            minContactDelay.valueAsNumber <= maxContactDelay.valueAsNumber;
    }

    function updateLiveContactStatus() {
        let status = 'Off';
        if (liveContactEnabled) {
            const active = getTradeApp()?.transient?.search?.active;
            if (!validContactDelays()) status = 'Enter positive delays with Min ≤ Max';
            else if (!active?.live) status = 'Waiting for live search';
            else if (active.dirty) status = 'Filters changed. Run Search';
            else status = 'Waiting for new items';
            status += ' · ' + liveContactClicks + ' clicks';
        }
        if (liveContactStatus.textContent !== status) liveContactStatus.textContent = status;
    }

    function syncLiveContactSession(active) {
        const session = active?.live ? active.localId : null;
        if (session === liveContactSession) return;
        liveContactSession = session;
        clearContactDelay();
        pendingLiveListings.clear();
        awaitingTravelConfirmation.clear();
        knownLiveListings.clear();
        for (const row of document.querySelectorAll(`${tradeRoot} .resultset > .row[data-id]`)) {
            knownLiveListings.add(row.getAttribute('data-id'));
        }
    }

    function processLiveContacts() {
        liveContactScheduled = false;
        if (!liveContactEnabled) return;
        const app = getTradeApp();
        const active = app?.transient?.search?.active;
        syncLiveContactSession(active);
        updateLiveContactStatus();
        if (app?.state.tab !== 'search' || !active?.live || active.dirty) {
            clearContactDelay();
            pendingLiveListings.clear();
            awaitingTravelConfirmation.clear();
            for (const row of document.querySelectorAll(`${tradeRoot} .resultset > .row[data-id]`)) {
                knownLiveListings.add(row.getAttribute('data-id'));
            }
            return;
        }

        if (!validContactDelays()) return;
        const contacts = readyLiveContacts(app, nextContactAt > performance.now());
        const nextContact = contacts.next().value;
        if (!nextContact) {
            clearContactDelay();
            return;
        }

        const { id, button, isTravel, confirmTravel } = nextContact;
        const remainingDelay = nextContactAt - performance.now();
        if (remainingDelay > 0 && id !== lastContactId) {
            if (liveContactTimer === undefined) {
                liveContactTimer = setTimeout(() => {
                    liveContactTimer = undefined;
                    scheduleLiveContacts();
                }, Math.ceil(remainingDelay));
            }
            return;
        }

        if (confirmTravel) {
            awaitingTravelConfirmation.delete(id);
        } else {
            pendingLiveListings.delete(id);
            contactedListings.add(id);
            if (isTravel) awaitingTravelConfirmation.add(id);
        }

        liveContactClicks++;
        clearContactDelay();
        lastContactId = id;
        const clickedAt = performance.now();
        button.click();

        // Check for a second eligible listing only after sending the first click.
        if (!contacts.next().done) {
            const min = minContactDelay.valueAsNumber;
            const max = maxContactDelay.valueAsNumber;
            nextContactAt = clickedAt + min + Math.floor(Math.random() * (max - min + 1));
        }
        scheduleLiveContacts();
        updateLiveContactStatus();
    }

    function* readyLiveContacts(app, confirmationsFirst) {
        if (confirmationsFirst) yield* readyTravelConfirmations(app);

        const whisperLabel = app.translate('Direct Whisper');
        const travelLabel = app.translate('Travel to Hideout');
        for (const row of document.querySelectorAll(`${tradeRoot} .resultset > .row[data-id]`)) {
            const id = row.getAttribute('data-id');
            if (contactedListings.has(id)) continue;
            if (!knownLiveListings.has(id)) {
                knownLiveListings.add(id);
                pendingLiveListings.add(id);
            }
            if (!pendingLiveListings.has(id)) continue;
            const button = getReadyContactButton(row);
            if (!button || button.matches('.expired')) continue;
            const label = button.textContent.trim();
            const isWhisper = label === whisperLabel;
            const isTravel = label === travelLabel;
            if (!isWhisper && !isTravel) continue;

            if ((liveContactMode.value === 'whisper' && !isWhisper) ||
                (liveContactMode.value === 'travel' && !isTravel)) {
                pendingLiveListings.delete(id);
                continue;
            }
            yield { id, button, isTravel };
        }

        if (!confirmationsFirst) yield* readyTravelConfirmations(app);
    }

    function* readyTravelConfirmations(app) {
        if (!awaitingTravelConfirmation.size) return;
        const confirmTravelLabel = app.translate('In demand. Teleport anyway?');
        for (const id of awaitingTravelConfirmation) {
            const row = document.querySelector(`${tradeRoot} .resultset > .row[data-id="` + CSS.escape(id) + '"]');
            const button = row?.querySelector('button.direct-btn');
            if (!button || button.matches('.active')) {
                awaitingTravelConfirmation.delete(id);
                continue;
            }

            // The site also uses "expired" styling on its enabled in-demand prompt.
            if (!button.disabled && !button.matches('.disabled') && button.textContent.trim() === confirmTravelLabel) {
                yield { id, button, confirmTravel: true };
            }
        }
    }

    function getReadyContactButton(row) {
        const button = row.querySelector('button.direct-btn');
        return button && !button.disabled && !button.matches('.disabled, .active') ? button : null;
    }

    function clearContactDelay() {
        clearTimeout(liveContactTimer);
        liveContactTimer = undefined;
        nextContactAt = 0;
    }

    function scheduleLiveContacts() {
        if (!liveContactEnabled || liveContactScheduled) return;
        liveContactScheduled = true;
        queueMicrotask(processLiveContacts);
    }

    const liveContactObserver = new MutationObserver(scheduleLiveContacts);

    liveContactToggle.addEventListener('click', () => {
        if (!liveContactEnabled) {
            const app = getTradeApp();
            if (!app?.$store?.subscribe) {
                liveContactStatus.textContent = 'Trade app is still loading';
                return;
            }

            liveContactEnabled = true;
            liveContactSession = null;
            syncLiveContactSession(app.transient.search.active);
            // Baseline unfetched hits too, so loading older results cannot trigger contact.
            for (const result of app.transient.search.active?.results ?? []) {
                for (const id of Array.isArray(result.result) ? result.result : [result.result]) {
                    if (id) knownLiveListings.add(id);
                }
            }
            // Store updates handle live-search transitions. New items are detected
            // from rendered row IDs instead of depending on private mutation payloads.
            liveContactUnsubscribe = app.$store.subscribe((mutation, state) => {
                syncLiveContactSession(state.transient.search.active);
                scheduleLiveContacts();
            });
            liveContactObserver.observe(document.querySelector(tradeRoot), {
                subtree: true, childList: true, characterData: true,
                attributes: true, attributeFilter: ['class', 'disabled', 'data-id']
            });
            scheduleLiveContacts();
        } else {
            liveContactEnabled = false;
            liveContactUnsubscribe?.();
            liveContactObserver.disconnect();
            clearContactDelay();
            pendingLiveListings.clear();
            awaitingTravelConfirmation.clear();
        }

        liveContactToggle.textContent = liveContactEnabled ? 'On' : 'Off';
        liveContactToggle.setAttribute('aria-pressed', String(liveContactEnabled));
        liveContactToggle.setAttribute('aria-label', liveContactEnabled ? 'Disable live contact' : 'Enable live contact');
        updateLiveContactStatus();
    });

    minContactDelay.addEventListener('input', scheduleLiveContacts);
    maxContactDelay.addEventListener('input', scheduleLiveContacts);

    liveContactMode.addEventListener('change', () => {
        // A mode change applies to the next arrivals.
        clearContactDelay();
        pendingLiveListings.clear();
        awaitingTravelConfirmation.clear();
        updateLiveContactStatus();
    });

    //document listeners
    $(document)
        .on('mouseenter', `${tradeRoot} .resultset > .row`, function(){ checkFilters(this) })
        .on('mouseenter', searchMod, function(){ addButtons(this) })
        .on('mouseleave', searchMod, function(){ $(this).find('.finer-filter-buttons').detach() })
        .on('click', '.finer-filter-buttons button', function(e){ addOrRemoveFilter(e, this) })
        //-----------step 4 : on button click in the global div, add the corresponding mods to the search
        .on('click','#finer-search-global > .finer-search-global-body > .finer-search-global-section.mods > .finer-search-global-section-body > .finer-global-btn > .finer-global-btn-pm', function(e){ addPseudoMods(e) })
        .on('click','#finer-search-global > .finer-search-global-body > .finer-search-global-section.misc > .finer-search-global-section-body > .finer-global-btn > .finer-global-btn-pm', function(e){ addCurrencyLimit(e) })
        .on('click','.finer-search-global-toggle-collapsed', function(e){ toggleFiltersVisibility(e) })
        .on('mousedown', '#finer-search-global-title, #finer-live-contact-title', startPanelDrag)
        .on('mousemove', movePanelDrag)
        .on('mouseup', stopPanelDrag);

    $(window).on('blur', stopPanelDrag).on('resize', () => {
        for (const panel of [globalFiner[0], liveContactPanel]) {
            if (!panel.style.left || !panel.getClientRects().length) continue;
            const bounds = panel.getBoundingClientRect();
            positionPanel(panel, bounds.left, bounds.top);
        }
    });

    function startPanelDrag(event) {
        if (event.button !== 0) return;
        const panel = event.currentTarget.closest('#finer-search-global, #finer-live-contact');
        const bounds = panel.getBoundingClientRect();
        panelDrag = {
            panel,
            x: event.clientX - bounds.left,
            y: event.clientY - bounds.top
        };
        event.preventDefault();
    }

    function movePanelDrag(event) {
        if (!panelDrag) return;
        if (!(event.buttons & 1)) {
            stopPanelDrag();
            return;
        }
        positionPanel(panelDrag.panel, event.clientX - panelDrag.x, event.clientY - panelDrag.y);
    }

    function stopPanelDrag() {
        panelDrag = null;
    }

    function positionPanel(panel, left, top) {
        const bounds = panel.getBoundingClientRect();
        panel.style.left = Math.max(0, Math.min(left, window.innerWidth - bounds.width)) + 'px';
        panel.style.top = Math.max(0, Math.min(top, window.innerHeight - bounds.height)) + 'px';
        panel.style.right = 'auto';
        panel.style.bottom = 'auto';
    }

    const toggleFiltersVisibility = e => {
        const toggler = $(e.target);
        toggler.toggleClass('dnArr').toggleClass('upArr');
        toggler.parent().children('[class*="body"]')
//         .animate( {height: "toggle"}, 500, 'easeInOutQuint' )
        .toggleClass('hidden');
    };

    function updateMod(mod) {
        const app = getTradeApp();
        const id = statId(mod);
        const groups = app?.state?.stats ?? [];
        const filtered = Boolean(id && hasStatFilter(groups, id));
        const filterable = Boolean(id && !filtered && app?.static_?.knownStatsFlat?.[id]);
        $(mod).toggleClass('finer-filtered', filtered).toggleClass('finer-filterable', filterable);
        return filterable;
    }

    function checkFilters(row) {
        $(row).find(resultMod).each((_, mod) => updateMod(mod));
    }

    function addButtons(mod) {
        if (!updateMod(mod)) return;
        const rollDetails = $(mod).children('.lc.l').first();
        if (rollDetails.length) rollDetails.prepend(buttonsSpan);
        else $(mod).append(buttonsSpan);
    }

    function addOrRemoveFilter(e, button) {
        e.preventDefault();
        e.stopPropagation();
        const mod = $(button).closest(resultMod)[0];
        if (!mod || !updateMod(mod)) return;
        const id = statId(mod);
        const type = $(button).hasClass('finer-add-filter') ? 'and' : 'not';

        return changeSearch((store, state) => {
            if (hasStatFilter(state.stats, id)) return false;
            const group = state.stats.findIndex((entry, index) => index > 0 && entry.type === type && !entry.disabled);
            if (group < 0) {
                store.commit('pushStatGroup', { type, filters: [createFilter(id)] });
            } else {
                const index = state.stats[group].filters.findIndex(filter => filter.id === id);
                if (index < 0) {
                    store.commit('setStatFilter', { group, value: createFilter(id) });
                } else {
                    store.commit('setStatFilter', {
                        group, index, value: { ...state.stats[group].filters[index], disabled: false }
                    });
                }
            }
            updateMod(mod);
            buttonsSpan.detach();
            getTradeApp().$refs.toastr?.Add({
                msg: type === 'and' ? 'Mod added to your stat filters.' : 'Mod added to your exclusion filters.',
                progressbar: false,
                timeout: 3000
            });
            return true;
        });
    }

    function addPseudoMods(e) {
        const ids = $(e.currentTarget).parent().data('type').split(',').map(key => `pseudo.pseudo_${modMap[key]}`);
        const more = $(e.currentTarget).hasClass('plus');

        return changeSearch((store, state) => {
            let group = state.stats.findIndex(entry => entry.type === 'and' && !entry.disabled);
            if (group < 0) {
                if (!more) return false;
                group = state.stats.length;
                store.commit('pushStatGroup', { type: 'and' });
            }

            let changed = false;
            const filters = state.stats[group].filters;
            for (const id of ids) {
                const index = filters.findIndex(filter => filter.id === id);
                if (index < 0) {
                    if (!more) continue;
                    store.commit('setStatFilter', { group, value: createFilter(id) });
                } else {
                    const filter = filters[index];
                    const min = filter.value?.min || 0;
                    if (!min && !more) {
                        store.commit('removeStatFilter', { group, index });
                    } else {
                        store.commit('setStatFilter', {
                            group, index, value: { ...filter, value: { ...filter.value, min: min + (more ? 10 : -10) } }
                        });
                    }
                }
                changed = true;
            }
            return changed;
        });
    }

    function addCurrencyLimit(e) {
        const more = $(e.currentTarget).hasClass('plus');
        return changeSearch((store, state) => {
            const value = { ...state.filters.trade_filters?.filters?.price };
            if (!more && !value.max) return false;
            if (more) value.max = (value.max || 4) + 1;
            else if (value.max > 1) value.max -= 1;
            else delete value.max;
            store.commit('setPropertyFilter', { group: 'trade_filters', index: 'price', value });
            return true;
        });
    }
})(window.jQuery);
