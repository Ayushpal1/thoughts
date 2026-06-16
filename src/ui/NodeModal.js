export class NodeModal {

    constructor(engine) {

        this.engine = engine;

        this.modal =
            document.getElementById(
                "wordModal"
            );

        this.wordInput =
            document.getElementById(
                "wordInput"
            );

        this.tagInput =
            document.getElementById(
                "tagInput"
            );

        this.editingNode = null;

        document
            .getElementById(
                "closeModalBtn"
            )
            .addEventListener(
                "click",
                () => this.close()
            );

        document
            .getElementById(
                "saveWordBtn"
            )
            .addEventListener(
                "click",
                () => this.save()
            );

        this.availableTags = document.getElementById("availableTags");
    }

    open(node = null) {

        console.log("OPEN MODAL CALLED");

        this.editingNode = node;

        this.wordInput.value =
            node?.text || "";

        this.tagInput.value =
            node?.tags?.join(", ")
            || "";

        this.modal.classList.remove("hidden");
        this.renderTagChips();
    }

    close() {

        this.modal.classList.add(
            "hidden"
        );

        this.editingNode = null;
    }

    save() {

        const word =
            this.wordInput.value.trim();

        const tags =
            this.tagInput.value
                .split(",")
                .map(
                    tag =>
                        tag
                            .trim()
                            .toLowerCase()
                )
                .filter(
                    tag =>
                        tag.length > 0
                );

        if (!word) return;

        if (this.editingNode) {

            this.engine.updateNode(
                this.editingNode.id,
                word,
                tags
            );

        } else {
            const camera =
                this.engine.camera;

            const canvas =
                this.engine.ctx.canvas;

            const centerWorld =
                camera.screenToWorld({
                    x: canvas.width / 2,
                    y: canvas.height / 2
                });

            this.engine.addNode(
                word,
                tags,
                centerWorld.x,
                centerWorld.y
            );
        }

        this.close();
    }

    renderTagChips() {

        this.availableTags.innerHTML = "";

        const tags = this.engine.getAllTags();

        for (
            const tag
            of tags
        ) {

            const chip =
                document.createElement(
                    "div"
                );

            chip.className =
                "tag-chip";

            chip.textContent =
                tag;

            chip.addEventListener(
                "click",
                () => {

                    const current =
                        this.tagInput.value
                            .trim();

                    const existing =
                        current
                            ? current
                                .split(",")
                                .map(
                                    t =>
                                        t.trim()
                                            .toLowerCase()
                                )
                            : [];

                    if (
                        existing.includes(
                            tag
                        )
                    ) {
                        return;
                    }

                    existing.push(
                        tag
                    );

                    this.tagInput.value =
                        existing.join(
                            ", "
                        );
                }
            );

            this.availableTags
                .appendChild(
                    chip
                );
        }
    }
}