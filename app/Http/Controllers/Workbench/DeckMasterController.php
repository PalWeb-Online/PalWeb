<?php

namespace App\Http\Controllers\Workbench;

use App\Http\Controllers\Controller;
use App\Http\Resources\DeckResource;
use App\Models\Deck;
use App\Services\QuizService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeckMasterController extends Controller
{
    public function __construct(
        private readonly QuizService $quizService
    ) {
    }

    public function getDecks(Request $request): JsonResponse
    {
        $user = $request->user();

        $decks = $request->query('mode') === 'study'
            ? Deck::query()
                ->whereHasBookmark($user)
                ->with([
                    'terms' => fn ($q) => $q
                        ->whereNotNull('deck_term.gloss_id')
                        ->withUserCard(),
                    'scores'
                ])
                ->get()
            : $user->decks()
                ->with([
                    'terms' => fn ($q) => $q->whereNotNull('deck_term.gloss_id'),
                ])
                ->get();

        return response()->json([
            'decks' => DeckResource::collection($decks),
        ]);
    }

    public function getQuiz(Request $request, Deck $deck): JsonResponse
    {
        $settings = $request->input('settings', []);

        $quiz = $this->quizService->generateQuiz($deck, $settings);

        return response()->json([
            'quiz' => $quiz,
        ]);
    }

    public function loadTermDependencies(Deck $deck): JsonResponse
    {
        $terms = $deck->terms()
            ->whereNotNull('deck_term.gloss_id')
            ->with('inflections')
            ->get(['terms.id']);

        return response()->json([
            'terms' => $terms->map(fn ($term) => [
                'id' => $term->id,
                'inflections' => $term->inflections,
            ]),
        ]);
    }
}
