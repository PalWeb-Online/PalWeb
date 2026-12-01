import {nextTick, watch} from 'vue';
import {useRoute} from 'vue-router';

export function scrollToHashTarget(hash, documentRef = globalThis.document) {
    if (!hash || hash.length < 2) {
        return false;
    }

    const target = documentRef?.getElementById(hash.slice(1));

    if (!target) {
        return false;
    }

    target.scrollIntoView();
    return true;
}

export function watchHashScroll(route, isReady, routeName, scrollTarget = scrollToHashTarget) {
    return watch([() => route.hash, () => route.name, isReady], async () => {
        const hash = route.hash;

        if (route.name !== routeName || !isReady.value || !hash) {
            return;
        }

        await nextTick();

        if (route.name !== routeName || !isReady.value || route.hash !== hash) {
            return;
        }

        scrollTarget(hash);
    }, {immediate: true, flush: 'post'});
}

export function useHashScroll(isReady, routeName) {
    return watchHashScroll(useRoute(), isReady, routeName);
}