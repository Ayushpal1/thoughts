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

        this.descriptionInput =
            document.getElementById(
                "descriptionInput"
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

        this.tagInput.addEventListener(
            "input",
            () => this.renderTagChips()
        );
    }

    open(node = null) {

        console.log("OPEN MODAL CALLED");

        this.editingNode = node;

        this.wordInput.value =
            node?.text || "";

        this.tagInput.value =
            node?.tags?.join(", ")
            || "";

        this.descriptionInput.value =
            node?.description || "";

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

        const description =
            this.descriptionInput.value.trim();

        if (!word) return;

        if (this.editingNode) {

            const updatedNode =
                this.engine.updateNode(
                this.editingNode.id,
                word,
                tags,
                description
            );

            if (!updatedNode) {
                alert("A node with this word already exists.");
                return;
            }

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

            const addedNode =
                this.engine.addNode(
                word,
                tags,
                description,
                centerWorld.x,
                centerWorld.y
            );

            if (!addedNode) {
                alert("A node with this word already exists.");
                return;
            }
        }

        this.close();
    }

    renderTagChips() {

        this.availableTags.innerHTML = "";

        const tags = this.engine.getAllTags();
        const selectedTags = this.getInputTags();

        for (const tag of tags) {
            const chip = document.createElement("div");

            chip.className = "tag-chip";
            chip.classList.toggle(
                "selected",
                selectedTags.includes(tag)
            );

            chip.textContent = tag;

            chip.addEventListener(
                "click",
                () => {

                    const existing = this.getInputTags();
                    const tagIndex = existing.indexOf(tag);

                    if (tagIndex >= 0) {
                        existing.splice(tagIndex, 1);
                    } else {
                        existing.push(tag);
                    }

                    this.tagInput.value =
                        existing.join(
                            ", "
                        );

                    this.renderTagChips();
                }
            );

            this.availableTags
                .appendChild(
                    chip
                );
        }
    }

    getInputTags() {

        return this.tagInput.value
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
    }
}
