import { BoardRepository } from "./BoardRepository.js";

export class LocalStorageBoardRepository extends BoardRepository {
    STORAGE_KEY = "knowledge-canvas-boards";

    loadBoards() {
        const raw = localStorage.getItem(this.STORAGE_KEY);

        if (!raw) {
            return { currentBoardId: null, boards: [] };
        }

        return JSON.parse(raw);
    }

    saveBoards(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    }

    createBoard(name) {
        const data = this.loadBoards();

        const board = {
            id: crypto.randomUUID(),

            name,

            createdAt: Date.now(),

            updatedAt: Date.now(),

            nodes: [],
            connections: [],
            shapes: [],
            todos: []
        };

        data.boards.push(board);

        if (!data.currentBoardId) {
            data.currentBoardId = board.id;
        }

        this.saveBoards(data);

        return board;
    }

    clearBoard(id) {
        const data = this.loadBoards();

        const board = data.boards.find(b => b.id === id);

        if (!board) {
            return;
        }

        board.nodes = [];
        board.connections = [];
        board.shapes = [];
        board.todos = [];

        board.updatedAt = Date.now();

        this.saveBoards(data);
    }

    deleteBoard(id) {
        const data = this.loadBoards();

        data.boards = data.boards.filter(b => b.id !== id);

        this.saveBoards(data);
    }
}
