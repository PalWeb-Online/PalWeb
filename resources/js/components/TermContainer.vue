<script setup>
import {computed, ref} from 'vue';
import {useTerm} from '../composables/terms/useTerm.js';
import TermActions from './Actions/TermActions.vue';
import PinButton from './PinButton.vue';
import TermDeckToggleButton from './TermDeckToggleButton.vue';
import PronunciationItem from './PronunciationItem.vue';
import SentenceItem from './SentenceItem.vue';
import DeckItem from './DeckItem.vue';
import ChartCliticization from './Charts/ChartCliticization.vue';
import ChartInflection from './Charts/ChartInflection.vue';
import ChartConjugation from './Charts/ChartConjugation.vue';
import DialogLine from './Charts/DialogLine.vue';
import LoadingSpinner from '../Shared/LoadingSpinner.vue';
import CardItem from './CardItem.vue';
import {useUserStore} from '../stores/UserStore.js';
import GlossItem from './GlossItem.vue';
import AppTip from './AppTip.vue';
import {useRouter} from 'vue-router';
import ZatuneComment from './ZatuneComment.vue';

const router = useRouter();
const UserStore = useUserStore();

const props = defineProps({
    model: {
        type: Object,
        required: false,
        default: null,
    },
});

const {
    term,
    variants,
    references,
    derivatives,
    source,
    hostForms,
    responseForms,
    constructForms,
    inflections,
    isLoading,
} = useTerm(() => props.model);

const showPronunciations = ref(false);
const pronunciationsFetched = ref(false);

const fetchPronunciations = async () => {
    try {
        const response = await axios.get(`/api/terms/${term.id}/pronunciations`);
        const pronunciations = response.data.filter(pronunciation =>
            !term.pronunciations.some(existing => existing.id === pronunciation.id),
        );

        term.pronunciations.push(...pronunciations);
        pronunciationsFetched.value = true;
        showPronunciations.value = true;

    } catch (error) {
        console.error('Error fetching Pronunciations:', error);
    }
};

const showSentences = ref(new Map());
const sentencesFetched = ref(new Map());
const loadingSentences = ref(new Map());

const fetchSentences = async (glossId) => {
    loadingSentences.value.set(glossId, true);

    try {
        const gloss = term.glosses.find(gloss => gloss.id === glossId);

        const response = await axios.get(`/api/terms/${term.id}/sentences/${glossId}`);
        const sentences = response.data.filter(sentence =>
            !gloss.sentences.some(existing => existing.id === sentence.id),
        );

        gloss.sentences.push(...sentences);
        sentencesFetched.value.set(glossId, true);
        showSentences.value.set(glossId, true);
        loadingSentences.value.set(glossId, false);

    } catch (error) {
        console.error('Error fetching Pronunciations:', error);
        loadingSentences.value.set(glossId, false);
    }
};

const toggleShowSentences = (glossId) => {
    const currentState = showSentences.value.get(glossId) || false;
    showSentences.value.set(glossId, !currentState);
};

const glossRelatives = (glossId, types) => {
    return term.relatives.filter(relative => {
        return relative.gloss_id === glossId && types.includes(relative.type);
    });
};

const attributeLinks = {
    collective: {
        text: 'nouns',
        url: router.resolve({
            name: 'wiki.show',
            params: { slug: 'nouns' },
        }).href,
    },
    demonym: {
        text: 'adjectives',
        url: router.resolve({
            name: 'wiki.show',
            params: { slug: 'adjectives' },
        }).href,
    },
    defect: {
        text: 'adjectives',
        url: router.resolve({
            name: 'wiki.show',
            params: { slug: 'adjectives' },
        }).href,
    },
    pseudo: {
        text: 'verbs',
        url: router.resolve({
            name: 'wiki.show',
            params: { slug: 'verbs' },
        }).href,
    },
};

const localeKey = (value) => value?.toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const etymology = computed(() => {
    const data = {};

    data.origin = `<span style="text-transform: capitalize">${term.etymology.type}</span>${term.etymology.source ? ` <span style="font-style: italic">${term.etymology.source}</span>` : ''}. `;

    const singPatterns = term.patterns.filter(pattern => pattern.type === 'singular');
    data.singPatterns = [];

    if (singPatterns.length > 0) {
        data.singPatterns.push({
            type: 'text',
            value: 'In the ',
        });
        singPatterns.forEach((pattern) => {
            const formattedPattern = pattern.form ? pattern.pattern.toUpperCase() : pattern.pattern;

            data.singPatterns.push({
                type: 'link',
                label: (pattern.form ? `Form ${pattern.form} ` : '') + formattedPattern,
                hash: pattern.form ? '#derived-terms' : '#singular-patterns',
            });
        });
        data.singPatterns.push({
            type: 'text',
            value: ' pattern. ',
        });
    }

    const plurPatterns = term.patterns.filter(pattern => pattern.type === 'plural');
    data.plurPatterns = [];

    if (plurPatterns.length > 0) {
        data.plurPatterns.push({
            type: 'text',
            value: 'Has a ',
        });
        plurPatterns.forEach((pattern, index) => {
            data.plurPatterns.push({
                type: 'link',
                label: pattern.pattern,
            });
            data.plurPatterns.push({
                type: 'text',
                value: ['-īn', '-āt'].includes(pattern.pattern) ? ' sound' : ' broken',
            });
            data.plurPatterns.push({
                type: 'text',
                value: index < plurPatterns.length - 1 ? ', ' : '',
            });
        });
        data.plurPatterns.push({
            type: 'text',
            value: ' plural. ',
        });
    }

    const components = term.relatives.filter(relative => relative.type === 'component') ?? [];
    data.components = [];

    if (components.length > 0) {
        data.components.push({
            type: 'text',
            value: 'Idiom from ',
        });
        components.forEach((comp, index) => {
            data.components.push({
                type: 'link',
                slug: comp.slug,
                label: `${comp.term} (${comp.translit})`,
            });
            data.components.push({
                type: 'text',
                value: index < components.length - 1 ? ', ' : '. ',
            });
        });
    }

    const descendants = term.relatives.filter(relative => relative.type === 'descendant') ?? [];
    data.descendants = [];

    if (descendants.length > 0) {
        data.descendants.push({
            type: 'text',
            value: `Component of `,
        });
        descendants.forEach((comp, index) => {
            data.descendants.push({
                type: 'link',
                slug: comp.slug,
                label: `${comp.term} (${comp.translit})`,
            });
            data.descendants.push({
                type: 'text',
                value: index < descendants.length - 1 ? ', ' : '. ',
            });
        });
    }

    const derivativeMap = {
        ap: 'Active Participle',
        pp: 'Passive Participle',
        vn: 'Verbal Noun',
    };

    data.source = [];

    if (source.value && term.derived_type) {
        data.source.push({
            type: 'text',
            value: `<b>${derivativeMap[term.derived_type]}</b> of `,
        });
        data.source.push({
            type: 'link',
            slug: source.value.slug,
            label: `${source.value.term} (${source.value.translit})`,
        });
        data.source.push({
            type: 'text',
            value: '. ',
        });
    }

    return data;
});
</script>

<template>
    <template v-if="! isLoading">
        <div class="window-container">
            <div class="window-header">
                <RouterLink :to="{ name: 'terms.index' }" class="material-symbols-rounded">home</RouterLink>
                <div class="window-header-url">www.palweb.app/library/terms/{term}</div>
                <TermDeckToggleButton :model="term"/>
                <RouterLink :to="{ name: 'terms.random' }" class="material-symbols-rounded">
                    keyboard_double_arrow_right
                </RouterLink>
            </div>
            <div class="window-section-head">
                <h1>{{ $t('actions.models.term') }}</h1>
                <PinButton modelType="term" :model="term"/>
                <TermActions :model="term"/>
            </div>
            <div class="term-container-head">
                <CardItem v-if="UserStore.isStudent" :card="term.card"/>
                <div class="term-headword">
                    <div class="term-headword-term">
                        <div class="term-headword-arb">{{ term.term }}</div>
                        <div class="term-headword-eng">({{ term.translit }})</div>
                    </div>
                    <div class="term-headword-data">{{ $t(`term.category.${term.category}`) }}.
                        <template v-for="attribute in term.attributes" :key="attribute.id">
                            <template v-if="attributeLinks[attribute.attribute]">
                                <a :href="attributeLinks[attribute.attribute].url" class="attribute-link"
                                   target="_blank">
                                    {{ $t(`term.filters.attributes.${localeKey(attribute.attribute)}`) }}.
                                    {{ ' ' }}
                                </a>
                            </template>
                            <template v-else-if="['idiom', 'clitic'].includes(attribute.attribute)">
                                <span style="font-weight: 400; font-style: italic">
                                    {{ $t(`term.filters.attributes.${localeKey(attribute.attribute)}`) }}.
                                    {{ ' ' }}
                                </span>
                            </template>
                            <template v-else>
                                <span style="font-weight: 400">
                                    {{ $t(`term.filters.attributes.${localeKey(attribute.attribute)}`) }}.
                                    {{ ' ' }}
                                </span>
                            </template>
                        </template>
                        <template v-if="constructForms.length > 0">
                            <span style="font-weight: 400">{{ $t('components.term.construct') }}</span>
                            {{ constructForms[0].inflection }} ({{ constructForms[0].translit }})
                        </template>
                        <template v-if="term.category === 'verb'">
                            <RouterLink :to="{ name: 'wiki.show', params: { slug: 'verb-forms' } }" target="_blank"
                                        style="font-style: italic">
                                {{ $t('term.filters.form.option', { form: term.patterns[0]?.form }) }}.
                            </RouterLink>
                            {{ ' ' }}
                            <template v-for="derivative in derivatives">
                                <span style="font-weight: 400">{{ derivative.type }}:</span>
                                {{ ' ' }}
                                <RouterLink :to="{ name: 'terms.show', params: { term: derivative.slug } }">
                                    {{ derivative.term }} ({{ derivative.translit }})
                                </RouterLink>
                                {{ ' ' }}
                            </template>
                        </template>
                        <template v-if="term.derived_type">
                            <RouterLink :to="{ name: 'wiki.show', params: { slug: 'verb-forms' } }" target="_blank"
                                        style="font-style: italic">
                                {{ term.derived_type }}.
                            </RouterLink>
                            {{ ' ' }}
                            <span style="font-weight: 400">verb:</span>
                            {{ ' ' }}
                            <RouterLink :to="{ name: 'terms.show', params: { term: source.slug } }">
                                {{ source.term }} ({{ source.translit }})
                            </RouterLink>
                        </template>
                    </div>
                </div>
                <div class="term-references"
                     v-if="term.spellings.length + variants.length + references.length > 0">
                    <div v-if="references.length > 0">
                        <div>{{ $t('components.term.references.see') }}</div>
                        <RouterLink v-for="reference in references"
                                    :to="{ name: 'terms.show', params: { term: reference.slug } }">
                            {{ reference.term }} ({{ reference.translit }})
                        </RouterLink>
                    </div>
                    <div v-if="variants.length > 0">
                        <div>{{ $t('components.term.references.alt') }}</div>
                        <RouterLink v-for="variant in variants"
                                    :to="{ name: 'terms.show', params: { term: variant.slug } }">
                            {{ variant.term }} ({{ variant.translit }})
                        </RouterLink>
                    </div>
                    <div v-if="term.spellings.length > 0">
                        <div>{{ $t('components.term.references.or') }}</div>
                        <div v-for="spelling in term.spellings" style="font-weight: 700">
                            {{ spelling.spelling }}
                        </div>
                    </div>
                </div>
            </div>

            <div class="window-section-head">
                <h2>{{ $t('components.term.sections.info') }}</h2>
            </div>
            <div class="term-etymology">
                <div class="term-data">
                    <span v-html="etymology.origin"></span>

                    <span v-for="(token, index) in etymology.source" :key="index">
                            <span v-if="token.type === 'text'" v-html="token.value"></span>
                            <RouterLink v-else-if="token.type === 'link'"
                                        :to="{ name: 'terms.show', params: { term: token.slug } }">
                              {{ token.label }}
                            </RouterLink>
                        </span>

                    <span v-for="(token, index) in etymology.singPatterns" :key="index">
                            <span v-if="token.type === 'text'" v-html="token.value"></span>
                            <RouterLink v-else-if="token.type === 'link'"
                                        :to="{ name: 'wiki.show', params: { slug: 'patterns' }, hash: token.hash }">
                              {{ token.label }}
                            </RouterLink>
                    </span>

                    <span v-for="(token, index) in etymology.plurPatterns" :key="index">
                            <span v-if="token.type === 'text'" v-html="token.value"></span>
                            <RouterLink v-else-if="token.type === 'link'"
                                        :to="{ name: 'wiki.show', params: { slug: 'patterns' }, hash: '#plural-patterns' }">
                              {{ token.label }}
                            </RouterLink>
                    </span>

                    <span v-for="(token, index) in etymology.components" :key="index">
                            <span v-if="token.type === 'text'" v-html="token.value"></span>
                            <RouterLink v-else-if="token.type === 'link'"
                                        :to="{ name: 'terms.show', params: { term: token.slug } }">
                              {{ token.label }}
                            </RouterLink>
                        </span>

                    <span v-for="(token, index) in etymology.descendants" :key="index">
                            <span v-if="token.type === 'text'" v-html="token.value"></span>
                            <RouterLink v-else-if="token.type === 'link'"
                                        :to="{ name: 'terms.show', params: { term: token.slug } }">
                              {{ token.label }}
                            </RouterLink>
                        </span>
                </div>
                <RouterLink class="term-root" v-if="term.root"
                            :to="{ name: 'roots.show', params: { root: term.root.id  } }">
                    <div class="term-root-ar">{{ term.root.ar }}</div>
                    <div class="term-root-en">({{ term.root.en }})</div>
                </RouterLink>
            </div>
            <div class="term-pronunciation">
                <div class="model-list">
                    <PronunciationItem v-if="showPronunciations" v-for="pronunciation in term.pronunciations"
                                       :model="pronunciation"/>
                    <PronunciationItem v-else :model="term.pronunciations[0]"/>
                </div>
                <button v-if="term.pronunciations_count > 1 && !pronunciationsFetched"
                        @click="fetchPronunciations" class="material-symbols-rounded">
                    keyboard_arrow_down
                </button>
                <button v-else-if="term.pronunciations_count > 1 && pronunciationsFetched && showPronunciations"
                        @click="showPronunciations = false" class="material-symbols-rounded">
                    keyboard_arrow_up
                </button>
                <button v-else-if="term.pronunciations_count > 1 && pronunciationsFetched && !showPronunciations"
                        @click="showPronunciations = true" class="material-symbols-rounded">
                    keyboard_arrow_down
                </button>
            </div>

            <div class="window-section-head">
                <h2>{{ $t('components.term.sections.glosses') }}</h2>
            </div>
            <AppTip v-if="term.derived_type === 'ap'">
                <p>You're viewing the page for a verb's <b>Active Participle</b>. Because its meaning is determined by
                    the verb it's derived from, some definitions may be abridged. Refer to the source verb for a full
                    list of this Term's Glosses & related Terms.</p>
            </AppTip>
            <div class="term-glosses">
                <GlossItem v-for="(gloss, index) in term.glosses" :key="gloss.id" :gloss="gloss" :position="index + 1">
                    <template #relatives>
                        <div class="gloss-item-relatives" v-if="glossRelatives(gloss.id, ['synonym']).length > 0">
                            {{ $t('components.term.relatives.synonym-abbr') }}
                            <RouterLink v-for="synonym in glossRelatives(gloss.id, ['synonym'])" :key="synonym.id"
                                        :to="{ name: 'terms.show', params: { term: synonym.slug } }">
                                {{ synonym.term }} ({{ synonym.translit }})
                            </RouterLink>
                        </div>
                        <div class="gloss-item-relatives" v-if="glossRelatives(gloss.id, ['antonym']).length > 0">
                            {{ $t('components.term.relatives.antonym-abbr') }}
                            <RouterLink v-for="antonym in glossRelatives(gloss.id, ['antonym'])" :key="antonym.id"
                                        :to="{ name: 'terms.show', params: { term: antonym.slug } }">
                                {{ antonym.term }} ({{ antonym.translit }})
                            </RouterLink>
                        </div>
                        <div class="gloss-item-relatives"
                             v-if="glossRelatives(gloss.id, ['isPatient', 'noPatient', 'hasObject']).length > 0"
                             v-for="pair in glossRelatives(gloss.id, ['isPatient', 'noPatient', 'hasObject'])"
                             :key="pair.id"
                        >
                            {{ pair.type }}
                            <RouterLink :to="{ name: 'terms.show', params: { term: pair.slug } }">
                                {{ pair.term }} ({{ pair.translit }})
                            </RouterLink>
                        </div>
                    </template>
                    <template #sentences>
                        <div v-if="gloss.sentences.length > 0" class="model-list">
                            <SentenceItem v-if="showSentences.get(gloss.id)" v-for="sentence in gloss.sentences"
                                          :model="sentence"
                                          :currentTerm="term.id" dialog/>
                            <SentenceItem v-else :model="gloss.sentences[0]" :currentTerm="term.id" dialog/>

                            <div class="model-list-toggle-expand"
                                 v-if="gloss.sentences_count > 1 && !sentencesFetched.get(gloss.id)">
                                <button @click="fetchSentences(gloss.id)">
                                    {{ $t('components.common.see-all') }} ({{ gloss.sentences_count }})
                                </button>
                                <LoadingSpinner v-show="loadingSentences.get(gloss.id)"/>
                            </div>

                            <div class="model-list-toggle-expand" v-if="sentencesFetched.get(gloss.id)">
                                <button @click="toggleShowSentences(gloss.id)">
                                    {{
                                        showSentences.get(gloss.id) ? $t('components.common.hide') : $t('components.common.expand')
                                    }}
                                </button>
                            </div>
                        </div>
                    </template>
                </GlossItem>
            </div>

            <ZatuneComment v-if="term.usage" :comment="term.usage"/>

            <ChartConjugation
                v-if="term.category === 'verb' && !term.attributes.map(attribute => attribute.attribute).includes('idiom') && !hostForms.length"
                :roots="term.root.all"
                :patterns="term.patterns"
                :derivatives="derivatives"
            />

            <ChartInflection
                v-if="['noun', 'adjective', 'numeral'].includes(term.category) && inflections.length > 0"
                :term="term"
                :inflections="inflections"
            />
            <ChartCliticization
                v-if="hostForms.length > 0"
                :inflections="hostForms"
            />

            <div class="chart-dialog" v-if="responseForms.length > 0">
                <DialogLine speaker="دعاء" :ar="term.term" :en="term.translit"/>
                <DialogLine speaker="جواب" align="ltr" v-for="response in responseForms"
                            :ar="response.inflection"
                            :en="response.translit"/>
            </div>

            <div class="term-image">
                <img v-if="term.image" :src="term.image" :alt="$t('components.common.alt.term-image')">
            </div>

            <div v-if="term.decks.length > 0" class="term-container-decks">
                <div class="featured-title m">{{ $t('components.term.featured-in') }}</div>
                <div class="model-list">
                    <DeckItem v-for="deck in term.decks" :model="deck"/>
                </div>
            </div>
        </div>
    </template>
</template>

<style scoped lang="scss">
.term-references {
    display: flex;
    flex-flow: row-reverse wrap;
    align-items: center;
    gap: 0.8rem 1.6rem;
    padding: 1.2rem;
    background: var(--color-pastel-light);

    & > * {
        display: flex;
        align-items: center;
        gap: 0.8rem;
    }
}

.term-pronunciation {
    display: grid;

    @media (width >= 960px) {
        .model-list {
            padding: 1.6rem;
        }
    }

    & > button {
        color: var(--color-dark-primary);
        background: var(--color-pastel-light);

        &:hover {
            text-decoration: none;
            background: var(--color-pastel-medium);
        }
    }
}

.term-etymology {
    display: grid;
    grid-template-columns: auto min-content;
    background: var(--color-pastel-light);
    direction: ltr;

    .term-root {
        grid-column: 2;
        display: flex;
        align-items: center;
        justify-content: center;
        white-space: nowrap;
        gap: 0.8rem;
        padding: 0.8rem 1.6rem;
        background: var(--color-pastel-light);
        border-inline-end: 1px solid var(--color-medium-primary);
        direction: rtl;

        &:hover {
            background: var(--color-accent-light);
            text-decoration: none;
        }

        .term-root-ar {
            font-family: var(--ar-body-font);
            font-size: 2.0rem;
        }

        .term-root-en {
            font-family: var(--mono-font);
            font-size: 1.6rem;
        }
    }

    .term-data {
        align-self: center;
        padding: 1.2rem 1.6rem;
    }
}

.term-image {
    width: 100%;
    display: flex;
    align-items: center;
    overflow: hidden;

    img {
        width: 100%;
    }
}

.model-list-toggle-expand {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    align-items: center;
    background: white;
    padding: 0.8rem 1.6rem;

    button {
        color: var(--color-medium-primary);
        font-family: var(--body-font);
        font-weight: 700;

        &:hover {
            text-decoration: underline;
        }
    }

    .loading-spinner {
        width: 3.2rem;
    }
}

.term-container-decks {
    background: var(--color-medium-primary);
    border-block-start: 1px solid var(--color-dark-primary);

    .featured-title {
        color: white;
        padding: 3.6rem 2.4rem;
    }
}
</style>
