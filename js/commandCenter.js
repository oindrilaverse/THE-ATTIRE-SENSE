/**
 * AttireSense – Fashion Intelligence Command Center Controller
 * Orchestrates Dual-Persona Toggle, Multimodal Bar, Snap & Style, Voice Input,
 * Tactile Parameter Chips, 3-Step Agent Reasoning Trace, Report Output, and StyleBot.
 */

import { PERSONA_CONFIG } from './presets.js';
import { analyzeImageFile, parseCommandIntent } from './intentParser.js';
import {
  generateReportData,
  renderReport,
  syncPredictedSizeOnRenderedCards,
} from './reportEngine.js';
import { createCartController } from './cartDrawer.js';
import { initGoldDustCanvas } from './goldDustCanvas.js';
import { PRODUCT_FALLBACK_IMAGE } from './catalog.js';
import {
  FIT_STUDIO_OPTIONS,
  formatHeightImperial,
  formatWeightLbs,
  predictSizeFromProfile,
  loadWishlist,
  saveWishlist,
  getSessionGeminiKey,
  setSessionGeminiKey,
  callGeminiIntentEnrichment,
} from './fitStudio.js';

document.addEventListener('DOMContentLoaded', () => {
  // ── 0. Interactive Gold Stardust Canvas Engine ──
  initGoldDustCanvas('#goldDustCanvas');

  // ── 1. Preserve Existing Hero Parallax Effect ──
  const bgVideo = document.querySelector('.bg-video');
  const headerContent = document.querySelector('.header-content');

  window.addEventListener(
    'scroll',
    () => {
      const scrolled = window.scrollY;
      if (scrolled < window.innerHeight) {
        if (bgVideo) bgVideo.style.transform = `translateY(${scrolled * 0.4}px)`;
        if (headerContent) {
          headerContent.style.transform = `translateY(${scrolled * 0.2}px)`;
          headerContent.style.opacity = Math.max(0, 1 - (scrolled / window.innerHeight) * 1.5);
        }
      }
    },
    { passive: true }
  );

  // ── 2. DOM References ──
  const commandCenter = document.getElementById('commandCenter');
  const commandKickerText = document.getElementById('commandKickerText');
  const personaButtons = document.querySelectorAll('.persona-btn');
  const commandInput = document.getElementById('commandInput');
  const btnSubmitCommand = document.getElementById('btnSubmitCommand');
  const submitBtnLabel = document.getElementById('submitBtnLabel');

  // Visual Dropzone ("Snap & Style")
  const btnUploadVisual = document.getElementById('btnUploadVisual');
  const visualFileInput = document.getElementById('visualFileInput');
  const visualPreviewStrip = document.getElementById('visualPreviewStrip');
  const visualThumb = document.getElementById('visualThumb');
  const visualFilename = document.getElementById('visualFilename');
  const visualColorDot = document.getElementById('visualColorDot');
  const visualToneMeta = document.getElementById('visualToneMeta');
  const btnRemoveVisual = document.getElementById('btnRemoveVisual');

  // Voice Input
  const btnVoiceInput = document.getElementById('btnVoiceInput');

  // Chips & Presets
  const chipsRow = document.getElementById('chipsRow');
  const presetsRow = document.getElementById('presetsRow');

  // Message & Trace & Report
  const messageBox = document.getElementById('messageBox');
  const agentTrace = document.getElementById('agentTrace');
  const traceStatusBadge = document.getElementById('traceStatusBadge');
  const traceSteps = [
    document.getElementById('traceStep1'),
    document.getElementById('traceStep2'),
    document.getElementById('traceStep3'),
  ];
  const traceMinis = [
    document.getElementById('traceMini1'),
    document.getElementById('traceMini2'),
    document.getElementById('traceMini3'),
  ];
  const traceDetails = [
    document.getElementById('traceStep1Detail'),
    document.getElementById('traceStep2Detail'),
    document.getElementById('traceStep3Detail'),
  ];
  const parsedJsonPreview = document.getElementById('parsedJsonPreview');

  const resultContainer = document.getElementById('recommendationResult');
  const adaptiveSectionEl = document.getElementById('adaptiveIntelligenceSection');
  const reportDom = {
    resultContainer,
    adaptiveSectionEl,
    outTitle: document.getElementById('outReportTitle'),
    outBreakdownTitle: document.getElementById('outBreakdownTitle'),
    outPaletteTitle: document.getElementById('outPaletteTitle'),
    outParagraph: document.getElementById('outParagraph'),
    tableRows: [
      { th: document.getElementById('row1Label'), td: document.getElementById('outOutfitType') },
      { th: document.getElementById('row2Label'), td: document.getElementById('outColorsText') },
      { th: document.getElementById('row3Label'), td: document.getElementById('outFabric') },
      { th: document.getElementById('row4Label'), td: document.getElementById('outStyling') },
      { th: document.getElementById('row5Label'), td: document.getElementById('outOccasion') },
    ],
    outColorPalette: document.getElementById('outColorPalette'),
  };

  // Shopping Bag & Express Checkout Drawer Controller
  const cartController = createCartController({
    triggerBtn: document.getElementById('cartTriggerPill'),
    countBadge: document.getElementById('cartCountBadge'),
    triggerSubtotal: document.getElementById('cartTriggerSubtotal'),
    backdrop: document.getElementById('cartBackdrop'),
    drawer: document.getElementById('cartDrawer'),
    closeBtn: document.getElementById('cartCloseBtn'),
    itemsList: document.getElementById('cartItemsList'),
    aovText: document.getElementById('aovProgressText'),
    aovFill: document.getElementById('aovProgressFill'),
    bundleStatusPill: document.getElementById('bundleStatusPill'),
    subtotalEl: document.getElementById('cartSubtotalVal'),
    discountRowEl: document.getElementById('cartDiscountRow'),
    discountEl: document.getElementById('cartDiscountVal'),
    shippingEl: document.getElementById('cartShippingVal'),
    totalEl: document.getElementById('cartTotalVal'),
    checkoutBtn: document.getElementById('btnExpressCheckout'),
    receiptPanel: document.getElementById('checkoutReceiptPanel'),
    receiptOrderId: document.getElementById('receiptOrderId'),
    receiptSummary: document.getElementById('receiptSummaryList'),
    continueBtn: document.getElementById('btnContinueStyling'),
  });

  // Fit & Vibe Studio + Engine Switcher + Quick-View Modal Refs
  const fitStudioPanel = document.getElementById('fitStudioPanel');
  const fitProfileSummaryBadge = document.getElementById('fitProfileSummaryBadge');
  const inpHeightRange = document.getElementById('inpHeightRange');
  const inpWeightRange = document.getElementById('inpWeightRange');
  const valHeightReadout = document.getElementById('valHeightReadout');
  const valWeightReadout = document.getElementById('valWeightReadout');
  const fitPredictedSizeBadge = document.getElementById('fitPredictedSizeBadge');
  const fitBodyTypePills = document.getElementById('fitBodyTypePills');
  const fitDepartmentPills = document.getElementById('fitDepartmentPills');
  const fitSeasonPills = document.getElementById('fitSeasonPills');
  const fitOccasionPills = document.getElementById('fitOccasionPills');
  const fitStylePills = document.getElementById('fitStylePills');
  const fitUndertoneSwatches = document.getElementById('fitUndertoneSwatches');

  const btnEngineToggle = document.getElementById('btnEngineToggle');
  const enginePopover = document.getElementById('enginePopover');
  const engineLabelText = document.getElementById('engineLabelText');
  const engineStatusDot = document.getElementById('engineStatusDot');
  const geminiSessionKeyInput = document.getElementById('geminiSessionKeyInput');
  const btnSaveGeminiKey = document.getElementById('btnSaveGeminiKey');
  const btnClearGeminiKey = document.getElementById('btnClearGeminiKey');

  const quickViewBackdrop = document.getElementById('quickViewBackdrop');
  const quickViewModal = document.getElementById('productQuickViewModal');
  const qvCloseBtn = document.getElementById('qvCloseBtn');
  const qvImage = document.getElementById('qvImage');
  const qvMatchPill = document.getElementById('qvMatchPill');
  const qvBrand = document.getElementById('qvBrand');
  const qvSku = document.getElementById('qvSku');
  const qvTitle = document.getElementById('qvTitle');
  const qvPrice = document.getElementById('qvPrice');
  const qvOrigPrice = document.getElementById('qvOrigPrice');
  const qvStockBadge = document.getElementById('qvStockBadge');
  const qvFitNote = document.getElementById('qvFitNote');
  const qvFabrics = document.getElementById('qvFabrics');
  const qvPersonalizedFit = document.getElementById('qvPersonalizedFit');
  const qvSizePills = document.getElementById('qvSizePills');
  const qvWishBtn = document.getElementById('qvWishBtn');
  const qvAddBtn = document.getElementById('qvAddBtn');

  // ── 3. State Management ──
  const buildInitialChipState = (personaId) => {
    const state = {};
    for (const chip of PERSONA_CONFIG[personaId].chips) {
      state[chip.id] = chip.defaultValue;
    }
    return state;
  };

  const initialSessionKey = getSessionGeminiKey();

  const state = {
    personaId: 'shopper',
    chipsByPersona: {
      shopper: buildInitialChipState('shopper'),
      merchant: buildInitialChipState('merchant'),
    },
    fitProfile: {
      heightCm: 170,
      weightKg: 62,
      bodyShape: 'Average',
      department: 'All',
      seasonLabel: 'Autumn / Breezy',
      occasion: 'Date Night',
      stylePreference: 'Elegant/Classic',
      undertone: 'Olive',
      predictedSize: 'M',
    },
    wishlistSet: loadWishlist(),
    engineMode: initialSessionKey ? 'gemini' : 'edge',
    visualContext: {
      hasImage: false,
      fileName: null,
      dimensions: null,
      dominantHex: null,
      temperature: null,
      brightness: null,
    },
    previewUrl: null,
    activeRunId: 0,
    lastParsedIntent: null,
    quickViewContext: null,
  };

  // ── 4. Helpers ──
  function showMessage(htmlText) {
    messageBox.className = 'message-box error';
    messageBox.innerHTML = htmlText;
    messageBox.style.display = 'block';
    messageBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function clearMessage() {
    messageBox.style.display = 'none';
    messageBox.innerHTML = '';
  }

  function resizeTextarea() {
    commandInput.style.height = 'auto';
    commandInput.style.height = `${Math.min(commandInput.scrollHeight, 180)}px`;
  }

  function closeAllPopovers() {
    chipsRow.querySelectorAll('.chip-popover.open').forEach((pop) => pop.classList.remove('open'));
  }

  // ── 5. Render Chips & Presets ──
  function renderChips() {
    const config = PERSONA_CONFIG[state.personaId];
    const activeValues = state.chipsByPersona[state.personaId];
    chipsRow.innerHTML = '';

    config.chips.forEach((chip) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'chip-wrapper';

      if (chip.type === 'toggle') {
        const isOn = Boolean(activeValues[chip.id]);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `param-chip ${isOn ? 'toggle-on' : ''}`;
        btn.setAttribute('aria-pressed', String(isOn));
        btn.dataset.chipId = chip.id;

        const lbl = document.createElement('span');
        lbl.className = 'param-chip-label';
        lbl.textContent = chip.label;

        const val = document.createElement('span');
        val.className = 'param-chip-value';
        val.textContent = isOn ? 'Active' : 'Off';

        btn.append(lbl, val);
        btn.addEventListener('click', () => {
          activeValues[chip.id] = !activeValues[chip.id];
          renderChips();
        });
        wrapper.appendChild(btn);
      } else {
        const currentVal = activeValues[chip.id];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'param-chip';
        btn.dataset.chipId = chip.id;
        btn.setAttribute('aria-haspopup', 'listbox');

        const lbl = document.createElement('span');
        lbl.className = 'param-chip-label';
        lbl.textContent = chip.label;

        const val = document.createElement('span');
        val.className = 'param-chip-value';
        val.textContent = currentVal;

        const caret = document.createElement('span');
        caret.className = 'chip-caret';
        caret.textContent = '▼';

        btn.append(lbl, val, caret);

        const popover = document.createElement('div');
        popover.className = 'chip-popover';
        popover.setAttribute('role', 'listbox');

        chip.options.forEach((opt) => {
          const optBtn = document.createElement('button');
          optBtn.type = 'button';
          optBtn.className = `chip-option-btn ${opt === currentVal ? 'selected' : ''}`;
          optBtn.textContent = opt;
          optBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            activeValues[chip.id] = opt;
            closeAllPopovers();
            renderChips();
          });
          popover.appendChild(optBtn);
        });

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const wasOpen = popover.classList.contains('open');
          closeAllPopovers();
          if (!wasOpen) popover.classList.add('open');
        });

        wrapper.append(btn, popover);
      }

      chipsRow.appendChild(wrapper);
    });
  }

  function renderPresets() {
    const config = PERSONA_CONFIG[state.personaId];
    presetsRow.innerHTML = '';

    const label = document.createElement('span');
    label.className = 'presets-label';
    label.textContent = 'Smart Prompts:';
    presetsRow.appendChild(label);

    config.presets.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-pill';
      btn.dataset.presetId = preset.id;
      btn.textContent = `✦ ${preset.label}`;
      btn.addEventListener('click', () => {
        commandInput.value = preset.query;
        resizeTextarea();
        Object.assign(state.chipsByPersona[state.personaId], preset.chips);
        if (state.personaId === 'shopper') {
          if (preset.chips.occasion) state.fitProfile.occasion = preset.chips.occasion;
          if (preset.chips.skinTone) state.fitProfile.undertone = preset.chips.skinTone;
          if (preset.chips.bodyShape) state.fitProfile.bodyShape = preset.chips.bodyShape;
          const matchedSeason = FIT_STUDIO_OPTIONS.seasons.find(
            (s) => s.climate === preset.chips.climate
          );
          if (matchedSeason) state.fitProfile.seasonLabel = matchedSeason.label;
          updateFitSummaryAndPredictor();
          renderFitStudioControls();
        }
        renderChips();
        clearMessage();
        commandInput.focus();
      });
      presetsRow.appendChild(btn);
    });
  }

  function switchPersona(nextPersonaId) {
    if (!PERSONA_CONFIG[nextPersonaId] || state.personaId === nextPersonaId) return;
    state.personaId = nextPersonaId;
    const config = PERSONA_CONFIG[nextPersonaId];

    personaButtons.forEach((btn) => {
      const isActive = btn.dataset.persona === nextPersonaId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    commandKickerText.textContent = config.kicker;
    commandInput.placeholder = config.placeholder;
    submitBtnLabel.textContent = config.submitLabel;

    closeAllPopovers();
    renderChips();
    renderPresets();
    clearMessage();
  }

  personaButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchPersona(btn.dataset.persona));
  });

  document.addEventListener('click', () => closeAllPopovers());

  // ── 6. Visual Garment / Moodboard Dropzone ("Snap & Style") ──
  function clearVisualAttachment() {
    if (state.previewUrl) {
      URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = null;
    }
    state.visualContext = {
      hasImage: false,
      fileName: null,
      dimensions: null,
      dominantHex: null,
      temperature: null,
      brightness: null,
    };
    visualFileInput.value = '';
    visualPreviewStrip.classList.remove('visible');
    visualThumb.removeAttribute('src');
  }

  async function handleImageFile(file) {
    if (!file) return;
    clearMessage();
    try {
      const { previewUrl, visualContext } = await analyzeImageFile(file);
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state.previewUrl = previewUrl;
      state.visualContext = visualContext;

      visualThumb.src = previewUrl;
      visualFilename.textContent = visualContext.fileName;
      visualColorDot.style.backgroundColor = visualContext.dominantHex;
      visualToneMeta.textContent = `${visualContext.dominantHex} · ${visualContext.temperature} · ${visualContext.dimensions}`;
      visualPreviewStrip.classList.add('visible');
    } catch (err) {
      showMessage(`<strong>Visual Upload Notice:</strong> ${err.message}`);
    }
  }

  btnUploadVisual.addEventListener('click', () => visualFileInput.click());
  visualFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (file) handleImageFile(file);
  });
  btnRemoveVisual.addEventListener('click', clearVisualAttachment);

  ['dragenter', 'dragover'].forEach((evt) => {
    commandCenter.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      commandCenter.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    commandCenter.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (evt === 'dragleave' && commandCenter.contains(e.relatedTarget)) return;
      commandCenter.classList.remove('drag-over');
    });
  });

  commandCenter.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) handleImageFile(file);
  });

  // ── 7. Voice-to-Intent Trigger (Web Speech API) ──
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  let isListening = false;

  if (!SpeechRecognition) {
    btnVoiceInput.classList.add('unsupported');
    btnVoiceInput.title = 'Voice input requires Chrome, Edge, or Safari Web Speech API';
  } else {
    recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        const prefix = commandInput.value.trim() ? `${commandInput.value.trim()} ` : '';
        commandInput.value = `${prefix}${transcript}`;
        resizeTextarea();
        commandInput.focus();
      }
    };

    recognition.onerror = (event) => {
      isListening = false;
      btnVoiceInput.classList.remove('listening');
      if (event.error !== 'no-speech' && event.error !== 'aborted') {
        showMessage(`<strong>Microphone Notice:</strong> Voice capture paused (${event.error}). You can continue typing directly.`);
      }
    };

    recognition.onend = () => {
      isListening = false;
      btnVoiceInput.classList.remove('listening');
    };
  }

  btnVoiceInput.addEventListener('click', () => {
    if (!recognition) {
      showMessage('<strong>Voice Input Unavailable:</strong> Your current browser does not expose the Web Speech API. Please type or choose a Smart Prompt preset.');
      return;
    }
    clearMessage();
    if (isListening) {
      recognition.stop();
      return;
    }
    try {
      isListening = true;
      btnVoiceInput.classList.add('listening');
      recognition.start();
    } catch {
      isListening = false;
      btnVoiceInput.classList.remove('listening');
    }
  });

  // ── 8. Command Input Auto-Expand & Enter Submit ──
  commandInput.addEventListener('input', resizeTextarea);
  commandInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      runCommandPipeline();
    }
  });
  btnSubmitCommand.addEventListener('click', () => runCommandPipeline());

  // ── 9. Agent Reasoning Trace + Report Execution ──
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function resetTraceUI() {
    agentTrace.classList.add('visible');
    agentTrace.open = false;
    traceStatusBadge.textContent = 'Reasoning...';
    traceStatusBadge.classList.remove('done');
    traceSteps.forEach((step) => step.classList.remove('active', 'complete'));
    traceMinis.forEach((mini) => mini && mini.classList.remove('active', 'complete'));
  }

  async function runCommandPipeline(options = {}) {
    const { overrideSkus = null } = options;
    const query = commandInput.value.trim();
    if (!query && !state.visualContext.hasImage && !overrideSkus) {
      showMessage(
        '<strong>Input Needed:</strong> Describe your styling or merchandising goal above, attach a reference image, or click one of the <em>Smart Prompts</em> below.'
      );
      resultContainer.classList.remove('show');
      if (adaptiveSectionEl) adaptiveSectionEl.classList.remove('show');
      return;
    }

    clearMessage();
    const runId = ++state.activeRunId;
    const chipState = { ...state.chipsByPersona[state.personaId] };
    const parsedIntent = parseCommandIntent({
      personaId: state.personaId,
      query,
      chipState,
      visualContext: state.visualContext,
      fitProfile: state.fitProfile,
    });
    state.lastParsedIntent = parsedIntent;

    resetTraceUI();
    parsedJsonPreview.textContent = JSON.stringify(parsedIntent, null, 2);

    // Step 1: Parsing Multimodal Context
    traceSteps[0].classList.add('active');
    if (traceMinis[0]) traceMinis[0].classList.add('active');
    const visualNote = parsedIntent.visual_context.hasImage
      ? ` + visual anchor ${parsedIntent.visual_context.dominantHex} (${parsedIntent.visual_context.temperature})`
      : '';
    traceDetails[0].textContent =
      parsedIntent.mode === 'shopper_copilot'
        ? `Mode: Shopper Copilot (${state.engineMode === 'gemini' ? 'Gemini Live' : 'Edge Heuristic'}) · ${state.fitProfile.heightCm}cm/${state.fitProfile.weightKg}kg (Size ${state.fitProfile.predictedSize}) · Occasion: ${parsedIntent.constraints.occasion}${visualNote}`
        : `Mode: Merchant Intelligence · Season: ${parsedIntent.constraints.target_season} · Tier: ${parsedIntent.constraints.price_tier}${visualNote}`;

    if (state.engineMode === 'gemini' && getSessionGeminiKey()) {
      try {
        const enrichment = await callGeminiIntentEnrichment({
          apiKey: getSessionGeminiKey(),
          query: query || 'Curate look from my Fit & Vibe profile',
          parsedIntent,
        });
        if (runId !== state.activeRunId) return;
        parsedIntent.gemini_enrichment = enrichment;
        if (parsedIntent.mode === 'shopper_copilot' && enrichment.refined_style) {
          parsedIntent.intent.inferred_style = enrichment.refined_style;
        }
        parsedJsonPreview.textContent = JSON.stringify(parsedIntent, null, 2);
      } catch (err) {
        traceDetails[0].textContent += ` · Gemini fallback to Edge Heuristic (${err.message})`;
      }
    } else {
      await sleep(180);
    }
    if (runId !== state.activeRunId) return;
    traceSteps[0].classList.remove('active');
    traceSteps[0].classList.add('complete');
    if (traceMinis[0]) {
      traceMinis[0].classList.remove('active');
      traceMinis[0].classList.add('complete');
    }

    // Step 2: Mapping Trend & Catalog Signals
    traceSteps[1].classList.add('active');
    if (traceMinis[1]) traceMinis[1].classList.add('active');
    traceDetails[1].textContent =
      parsedIntent.mode === 'shopper_copilot'
        ? `Retrieved top SKUs from 24-SKU catalog matching ${parsedIntent.intent.skin_tone} undertone, Size ${state.fitProfile.predictedSize} fit telemetry, and ${parsedIntent.constraints.budget_ceiling}.`
        : `Evaluated live 24-SKU stock & margin telemetry for ${parsedIntent.intent.category_focus} against ${parsedIntent.constraints.margin_target} mandate.`;

    await sleep(180);
    if (runId !== state.activeRunId) return;
    traceSteps[1].classList.remove('active');
    traceSteps[1].classList.add('complete');
    if (traceMinis[1]) {
      traceMinis[1].classList.remove('active');
      traceMinis[1].classList.add('complete');
    }

    // Step 3: Synthesizing Intelligence Report
    traceSteps[2].classList.add('active');
    if (traceMinis[2]) traceMinis[2].classList.add('active');
    const reportData = generateReportData(parsedIntent, { overrideSkus });
    traceDetails[2].textContent = `Compiled "${reportData.title}" (${reportData.rows.length} structured dimensions + ${reportData.palette.hexes.length} colorway swatches).`;

    await sleep(140);
    if (runId !== state.activeRunId) return;
    traceSteps[2].classList.remove('active');
    traceSteps[2].classList.add('complete');
    if (traceMinis[2]) {
      traceMinis[2].classList.remove('active');
      traceMinis[2].classList.add('complete');
    }
    traceStatusBadge.textContent = 'Complete';
    traceStatusBadge.classList.add('done');

    renderReport(reportData, reportDom, {
      wishlistSet: state.wishlistSet,
      onToggleWishlist: (skuCode) => {
        const saved = toggleWishlistSku(skuCode);
        return saved;
      },
      onInspectSku: (qvPayload) => {
        openQuickView(qvPayload);
      },
      onAddSingleItem: (skuObj, chosenSize) => {
        cartController.addItem(skuObj, chosenSize, false);
      },
      onAddCompleteLook: (entries) => {
        cartController.addBundle(entries);
      },
      onPublishStorefront: (featuredSkus) => {
        const merchantConstraints = state.chipsByPersona.merchant;
        const season = merchantConstraints.season || 'SS27';
        const tier = merchantConstraints.priceTier || 'Contemporary';
        switchPersona('shopper');
        commandInput.value = `Published ${season} ${tier} Capsule — live curated storefront collection`;
        resizeTextarea();
        state.chipsByPersona.shopper.occasion = season === 'Holiday Capsule' ? 'Formal/Event' : 'Date Night';
        state.chipsByPersona.shopper.climate = season === 'FW26/27' ? 'Cold/Winter' : 'Humid/Tropical';
        state.chipsByPersona.shopper.budget =
          tier === 'Luxury' || tier === 'Bridge Luxury' ? 'Luxury ($750+)' : '$350–$750';
        state.fitProfile.occasion = state.chipsByPersona.shopper.occasion;
        updateFitSummaryAndPredictor();
        renderFitStudioControls();
        renderChips();
        runCommandPipeline({ overrideSkus: featuredSkus });
      },
    });

    setTimeout(() => {
      if (runId === state.activeRunId) {
        resultContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  }

  // ── 10. Floating StyleBot Chat Widget (Preserved & Intent-Aware) ──
  const chatToggle = document.getElementById('chatToggle');
  const chatClose = document.getElementById('chatClose');
  const chatWidget = document.getElementById('chatWidget');
  const chatInput = document.getElementById('chatInput');
  const chatSend = document.getElementById('chatSend');
  const chatMessages = document.getElementById('chatMessages');

  chatToggle.addEventListener('click', () => {
    chatWidget.classList.toggle('active');
    if (chatWidget.classList.contains('active')) {
      chatInput.focus();
    }
  });

  chatClose.addEventListener('click', () => {
    chatWidget.classList.remove('active');
  });

  const aiResponses = [
    { keyword: 'wedding', text: 'For a wedding, tailoring is everything. A dark navy or charcoal suit is a timeless choice. If it is a summer outdoor wedding, a light grey or beige linen ensemble with a crisp white shirt is perfect.' },
    { keyword: 'date', text: 'Date nights are all about sophisticated confidence. Try a well-fitted dark pair of trousers over a subtle textured top, layered with a tailored jacket. Do not forget a signature scent.' },
    { keyword: 'interview', text: 'A classic navy or grey two-piece suit with a white shirt and a subtly patterned tie shows professionalism. Keep accessories minimal and shoes polished.' },
    { keyword: 'color', text: 'If you want to incorporate more color, start with earthy tones like olive, mustard, or burgundy. They are easier to match with neutrals like navy, black, and grey.' },
    { keyword: 'casual', text: 'For casual wear, focus on elevated basics: a premium cotton unbranded classic shirt, well-fitted trousers without distressing, and clean minimalist sneakers.' },
    { keyword: 'winter', text: 'Winter styling thrives on layering. A tailored wool peacoat over a cashmere turtleneck paired with heavy texture trousers creates an incredibly elegant silhouette.' },
    { keyword: 'summer', text: 'In the heat, breathability is key. Opt for seersucker, linen, or unlined cotton jackets. Light colors reflect heat and keep you looking effortlessly cool.' },
    { keyword: 'margin', text: 'For Merchant Intelligence targets above 65% GM, consolidate core greige fabrics across 2–3 key silhouettes and keep seasonal colorways tightly curated.' },
  ];

  const sendChatMessage = () => {
    const text = chatInput.value.trim();
    if (!text) return;

    const userBubble = document.createElement('div');
    userBubble.className = 'chat-bubble user';
    userBubble.innerText = text;
    chatMessages.appendChild(userBubble);

    chatInput.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;

    setTimeout(() => {
      const lcText = text.toLowerCase();
      let response =
        state.lastParsedIntent?.mode === 'merchant_intelligence'
          ? `Based on your active ${state.lastParsedIntent.constraints.target_season} Merchant brief (${state.lastParsedIntent.constraints.price_tier}, ${state.lastParsedIntent.constraints.margin_target}), focus on high-turn foundational SKUs paired with 1–2 statement silhouettes.`
          : 'That is an excellent stylistic question. Try entering your scenario in the Command Center above or ask about occasions like "wedding", "date", "summer", or "margin"!';

      for (const rule of aiResponses) {
        if (lcText.includes(rule.keyword)) {
          response = rule.text;
          break;
        }
      }

      const botBubble = document.createElement('div');
      botBubble.className = 'chat-bubble bot';
      botBubble.innerText = response;
      chatMessages.appendChild(botBubble);
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }, 450);
  };

  chatSend.addEventListener('click', sendChatMessage);
  chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendChatMessage();
  });

  // ── 11. Fit & Vibe Studio, Wishlist, Quick-View & Engine Switcher ──
  function toggleWishlistSku(skuCode) {
    let saved = false;
    if (state.wishlistSet.has(skuCode)) {
      state.wishlistSet.delete(skuCode);
      saved = false;
    } else {
      state.wishlistSet.add(skuCode);
      saved = true;
    }
    saveWishlist(state.wishlistSet);
    return saved;
  }

  function updateFitSummaryAndPredictor() {
    const predicted = predictSizeFromProfile(state.fitProfile);
    state.fitProfile.predictedSize = predicted;

    valHeightReadout.textContent = `${state.fitProfile.heightCm} cm · ${formatHeightImperial(
      state.fitProfile.heightCm
    )}`;
    valWeightReadout.textContent = `${state.fitProfile.weightKg} kg · ${formatWeightLbs(
      state.fitProfile.weightKg
    )}`;
    fitPredictedSizeBadge.innerHTML = `AI Size Auto-Predictor: <strong>Size ${predicted}</strong>`;
    fitProfileSummaryBadge.textContent = `${state.fitProfile.heightCm}cm · ${state.fitProfile.weightKg}kg · ${state.fitProfile.bodyShape} · Predicted: ${predicted} · ${state.fitProfile.undertone}`;

    syncPredictedSizeOnRenderedCards(adaptiveSectionEl, {
      heightCm: state.fitProfile.heightCm,
      weightKg: state.fitProfile.weightKg,
      predictedSize: predicted,
    });
  }

  function renderPillGroup(container, options, activeVal, onSelect) {
    container.innerHTML = '';
    options.forEach((opt) => {
      const label = typeof opt === 'string' ? opt : opt.label;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fit-pill ${label === activeVal ? 'active' : ''}`;
      btn.textContent = label;
      btn.addEventListener('click', () => {
        onSelect(opt);
      });
      container.appendChild(btn);
    });
  }

  function renderFitStudioControls() {
    renderPillGroup(fitBodyTypePills, FIT_STUDIO_OPTIONS.bodyTypes, state.fitProfile.bodyShape, (val) => {
      state.fitProfile.bodyShape = val;
      state.chipsByPersona.shopper.bodyShape = val;
      updateFitSummaryAndPredictor();
      renderFitStudioControls();
      renderChips();
    });

    renderPillGroup(fitDepartmentPills, FIT_STUDIO_OPTIONS.departments, state.fitProfile.department, (val) => {
      state.fitProfile.department = val;
      renderFitStudioControls();
    });

    renderPillGroup(fitSeasonPills, FIT_STUDIO_OPTIONS.seasons, state.fitProfile.seasonLabel, (opt) => {
      state.fitProfile.seasonLabel = opt.label;
      state.chipsByPersona.shopper.climate = opt.climate;
      renderFitStudioControls();
      renderChips();
    });

    renderPillGroup(fitOccasionPills, FIT_STUDIO_OPTIONS.occasions, state.fitProfile.occasion, (val) => {
      state.fitProfile.occasion = val;
      state.chipsByPersona.shopper.occasion = val;
      renderFitStudioControls();
      renderChips();
    });

    renderPillGroup(fitStylePills, FIT_STUDIO_OPTIONS.styles, state.fitProfile.stylePreference, (val) => {
      state.fitProfile.stylePreference = val;
      renderFitStudioControls();
    });

    fitUndertoneSwatches.innerHTML = '';
    FIT_STUDIO_OPTIONS.undertones.forEach((tone) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fit-undertone-btn ${tone.name === state.fitProfile.undertone ? 'active' : ''}`;
      btn.title = tone.name;
      btn.setAttribute('aria-label', `${tone.name} undertone`);

      const dot = document.createElement('span');
      dot.className = 'fit-undertone-dot';
      dot.style.backgroundColor = tone.hex;

      const lbl = document.createElement('span');
      lbl.textContent = tone.name;

      btn.append(dot, lbl);
      btn.addEventListener('click', () => {
        state.fitProfile.undertone = tone.name;
        state.chipsByPersona.shopper.skinTone = tone.name;
        updateFitSummaryAndPredictor();
        renderFitStudioControls();
        renderChips();
      });
      fitUndertoneSwatches.appendChild(btn);
    });
  }

  inpHeightRange.addEventListener('input', (e) => {
    state.fitProfile.heightCm = Number(e.target.value);
    updateFitSummaryAndPredictor();
  });

  inpWeightRange.addEventListener('input', (e) => {
    state.fitProfile.weightKg = Number(e.target.value);
    updateFitSummaryAndPredictor();
  });

  // Quick-View Modal Controller
  function openQuickView({ skuObj, matchScore, rationale, selectedSize }) {
    let modalSize = selectedSize || state.fitProfile.predictedSize || 'M';
    state.quickViewContext = { skuObj, modalSize };

    qvImage.src = skuObj.image || PRODUCT_FALLBACK_IMAGE;
    qvImage.onerror = () => {
      if (qvImage.src !== PRODUCT_FALLBACK_IMAGE) qvImage.src = PRODUCT_FALLBACK_IMAGE;
    };
    qvMatchPill.textContent = `${matchScore}% Match`;
    qvBrand.textContent = skuObj.brand;
    qvSku.textContent = skuObj.sku;
    qvTitle.textContent = skuObj.title;
    qvPrice.textContent = `$${skuObj.price}`;
    if (skuObj.originalPrice > skuObj.price) {
      qvOrigPrice.textContent = `$${skuObj.originalPrice}`;
      qvOrigPrice.style.display = 'inline';
    } else {
      qvOrigPrice.style.display = 'none';
    }
    qvStockBadge.textContent =
      skuObj.stockCount <= 7 ? `Low Stock · ${skuObj.stockCount} Left` : `In Stock (${skuObj.stockCount})`;
    qvFitNote.textContent = `${skuObj.fitNote} · ${rationale}`;
    qvFabrics.textContent = `Composition: ${skuObj.fabrics.join(' · ')} (${skuObj.colorName})`;
    qvPersonalizedFit.textContent = `Tailored Fit Note: Size ${state.fitProfile.predictedSize} recommended for your ${state.fitProfile.heightCm}cm / ${state.fitProfile.weightKg}kg (${state.fitProfile.bodyShape}) profile.`;

    qvSizePills.innerHTML = '';
    skuObj.sizes.forEach((sz) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sku-size-btn ${sz === modalSize ? 'active' : ''}`;
      btn.textContent = sz;
      btn.addEventListener('click', () => {
        modalSize = sz;
        qvSizePills.querySelectorAll('.sku-size-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
      qvSizePills.appendChild(btn);
    });

    const syncWishBtn = () => {
      const isSaved = state.wishlistSet.has(skuObj.sku);
      qvWishBtn.textContent = isSaved ? '♥ Saved' : '♡ Save';
      qvWishBtn.classList.toggle('saved', isSaved);
    };
    syncWishBtn();

    qvWishBtn.onclick = () => {
      const nowSaved = toggleWishlistSku(skuObj.sku);
      syncWishBtn();
      const cardWish = adaptiveSectionEl.querySelector(`.sku-card[data-sku="${skuObj.sku}"] .sku-wish-btn`);
      if (cardWish) {
        cardWish.classList.toggle('saved', nowSaved);
        cardWish.textContent = nowSaved ? '♥' : '♡';
      }
      const savedFilterPill = adaptiveSectionEl.querySelector('.storefront-filter-pill[data-filter="saved"]');
      if (savedFilterPill) {
        savedFilterPill.textContent = `♥ Saved (${state.wishlistSet.size})`;
      }
    };

    qvAddBtn.onclick = () => {
      cartController.addItem(skuObj, modalSize, true);
      closeQuickView();
    };

    quickViewBackdrop.classList.add('open');
    quickViewModal.classList.add('open');
    quickViewModal.setAttribute('aria-hidden', 'false');
  }

  function closeQuickView() {
    quickViewBackdrop.classList.remove('open');
    quickViewModal.classList.remove('open');
    quickViewModal.setAttribute('aria-hidden', 'true');
  }

  qvCloseBtn.addEventListener('click', closeQuickView);
  quickViewBackdrop.addEventListener('click', closeQuickView);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && quickViewModal.classList.contains('open')) {
      closeQuickView();
    }
  });

  // Engine Switcher Controller
  function updateEnginePillUI() {
    const isGemini = state.engineMode === 'gemini' && Boolean(getSessionGeminiKey());
    engineLabelText.textContent = isGemini ? 'Engine: Gemini Live ▾' : 'Engine: Edge Heuristic ▾';
    engineStatusDot.classList.toggle('live', isGemini);
    geminiSessionKeyInput.value = getSessionGeminiKey();
  }

  btnEngineToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = enginePopover.classList.toggle('open');
    btnEngineToggle.setAttribute('aria-expanded', String(isOpen));
  });

  enginePopover.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => {
    enginePopover.classList.remove('open');
    btnEngineToggle.setAttribute('aria-expanded', 'false');
  });

  btnSaveGeminiKey.addEventListener('click', () => {
    const key = geminiSessionKeyInput.value.trim();
    if (!key) {
      showMessage('<strong>API Key Needed:</strong> Paste a Gemini API key or click <em>Use Edge Heuristic</em>.');
      return;
    }
    setSessionGeminiKey(key);
    state.engineMode = 'gemini';
    updateEnginePillUI();
    enginePopover.classList.remove('open');
    clearMessage();
  });

  btnClearGeminiKey.addEventListener('click', () => {
    setSessionGeminiKey('');
    state.engineMode = 'edge';
    updateEnginePillUI();
    enginePopover.classList.remove('open');
    clearMessage();
  });

  // ── Initial Render ──
  const initialConfig = PERSONA_CONFIG[state.personaId];
  commandKickerText.textContent = initialConfig.kicker;
  commandInput.placeholder = initialConfig.placeholder;
  submitBtnLabel.textContent = initialConfig.submitLabel;
  updateEnginePillUI();
  updateFitSummaryAndPredictor();
  renderFitStudioControls();
  renderChips();
  renderPresets();
});
