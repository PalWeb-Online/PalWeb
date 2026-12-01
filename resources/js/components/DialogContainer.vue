<script setup>
import {useDialog} from '../composables/dialogs/useDialog.js';
import SentenceItem from './SentenceItem.vue';
import DialogActions from './Actions/DialogActions.vue';
import AppTip from './AppTip.vue';
import {computed, ref} from 'vue';
import ToggleSingle from './ToggleSingle.vue';
import LessonStatus from './LessonStatus.vue';
import ZatuneLoading from '../Shared/ZatuneLoading.vue';
import {useHashScroll} from '../composables/useHashScroll.js';

const props = defineProps({
    model: {
        type: Object,
        required: false,
        default: null,
    },
});

const showTerms = ref(true);
const showTranscription = ref(false);

const {
    dialog,
    isLoading,
    isLoadingTerms,
} = useDialog(props);

useHashScroll(computed(() => !isLoading.value && !isLoadingTerms.value), 'dialogs.show');
</script>

<template>
    <template v-if="!isLoading">
        <div class="window-container">
            <div class="window-header">
                <RouterLink :to="{ name: 'dialogs.index' }" class="material-symbols-rounded">home</RouterLink>
                <div class="window-header-url">www.palweb.app/academy/dialogs/{dialog}</div>
            </div>
            <div class="window-section-head">
                <h1>{{ $t('components.dialog.title') }}</h1>
                <DialogActions :model="dialog"/>
            </div>
            <AppTip v-if="!dialog.published">
                <p>This Dialog is currently a Draft, so it will not be visible to others on the site; this page is
                    only visible to admins. </p>
            </AppTip>

            <LessonStatus v-if="dialog.lesson" :lesson="dialog.lesson" :model="dialog"/>
            <div class="window-content-head">
                <div class="window-content-head-title" style="direction: rtl">{{ dialog.title }}</div>
                <div class="dialog-description" v-if="dialog.description">{{ dialog.description }}</div>
            </div>

            <template v-if="dialog.media">
                <div class="window-section-head">
                    <h2>{{ $t('components.dialog.sections.media') }}</h2>
                </div>
                <iframe :src="dialog.media" allowfullscreen></iframe>
            </template>

            <template v-if="!isLoadingTerms">
                <div class="window-section-head">
                    <h2>{{ $t('components.dialog.sections.options') }}</h2>
                </div>
                <div class="settings-wrapper">
                    <ToggleSingle v-model="showTerms" :label="$t('components.dialog.options.show-terms')"/>
                    <ToggleSingle v-model="showTranscription"
                                  :label="$t('components.common.options.show-transcription')"/>
                </div>
            </template>

            <div class="window-section-head">
                <h2>{{ $t('components.dialog.sections.transcript') }}</h2>
            </div>
            <ZatuneLoading v-if="isLoadingTerms"
                           message="Please wait for a moment while we load the data for all the Terms in every Sentence."/>
            <div class="model-list">
                <template v-for="sentence in dialog.sentences">
                    <SentenceItem :id="'position-' + sentence.position" :model="sentence" speaker
                                  :showTerms="showTerms"
                                  :showTranscription="showTranscription"
                    />
                </template>
            </div>
        </div>
    </template>
</template>
