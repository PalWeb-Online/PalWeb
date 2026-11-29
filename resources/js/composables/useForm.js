import {computed, reactive, ref} from "vue";
import isEqual from "lodash/isEqual";
import cloneDeep from "lodash/cloneDeep";

export function useForm(initialValues = {}, resettable = {}) {
    const form = reactive(cloneDeep(initialValues));
    const original = ref(cloneDeep(initialValues));
    const errors = ref({});
    const recentlySuccessful = ref(false);

    let originalResettable = Object.fromEntries(
        Object.entries(resettable).map(([field, value]) => [field, cloneDeep(value.value)])
    );

    let recentlySuccessfulTimeout = null;

    const payload = () => {
        return cloneDeep(form);
    };

    const isDirty = computed(() => {
        return !isEqual(payload(), original.value);
    });

    const normalizeErrors = (newErrors = {}) => {
        return Object.fromEntries(
            Object.entries(newErrors ?? {}).map(([field, error]) => [
                field,
                Array.isArray(error) ? error[0] : error,
            ])
        );
    };

    const setErrors = (newErrors = {}) => {
        errors.value = normalizeErrors(newErrors);
    };

    const clearErrors = (...fields) => {
        if (fields.length === 0) {
            errors.value = {};
            return;
        }

        const nextErrors = {...errors.value};

        fields.forEach((field) => {
            delete nextErrors[field];
        });

        errors.value = nextErrors;
    };

    const defaults = (values = null) => {
        original.value = cloneDeep(values ?? payload());
        originalResettable = Object.fromEntries(
            Object.entries(resettable).map(([field, value]) => [field, cloneDeep(value.value)])
        );
    };

    const reset = (...fields) => {
        const source = cloneDeep(original.value);

        Object.entries(resettable).forEach(([field, value]) => {
            if (fields.length === 0 || fields.includes(field)) {
                value.value = cloneDeep(originalResettable[field]);
            }
        });

        if (fields.length === 0) {
            Object.keys(form).forEach((key) => {
                delete form[key];
            });

            Object.assign(form, source);
            return;
        }

        fields.forEach((field) => {
            form[field] = cloneDeep(source[field]);
        });
    };

    const setRecentlySuccessful = () => {
        recentlySuccessful.value = true;

        if (recentlySuccessfulTimeout) {
            clearTimeout(recentlySuccessfulTimeout);
        }

        recentlySuccessfulTimeout = setTimeout(() => {
            recentlySuccessful.value = false;
        }, 2000);
    };

    return {
        form,
        errors,
        isDirty,
        recentlySuccessful,
        reset,
        payload,
        defaults,
        setErrors,
        clearErrors,
        setRecentlySuccessful,
    };
}
