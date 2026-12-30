import React, { Component } from "react";
import "./App.css";
import createFireRenderer from "./fireRenderer";
import Title from "./Title";

class App extends Component {
  constructor(props) {
    super(props);

    this.state = {
      pixelSize: 10,
      pixelSizeText: "10",
      height: 500,
      width: 150,
    };

    this.renderer = null;

    this.pallet = [
      "#070707",
      "#1f0707",
      "#2f0f07",
      "#470f07",
      "#571707",
      "#671f07",
      "#771f07",
      "#8f2707",
      "#9f2f07",
      "#af3f07",
      "#bf4707",
      "#c74707",
      "#DF4F07",
      "#DF5707",
      "#DF5707",
      "#D75F07",
      "#D7670F",
      "#cf6f0f",
      "#cf770f",
      "#cf7f0f",
      "#CF8717",
      "#C78717",
      "#C78F17",
      "#C7971F",
      "#BF9F1F",
      "#BF9F1F",
      "#BFA727",
      "#BFA727",
      "#BFAF2F",
      "#B7AF2F",
      "#B7B72F",
      "#B7B737",
      "#CFCF6F",
      "#DFDF9F",
      "#EFEFC7",
      "#FFFFFF",
    ];

    this.updateWindowDimensions = this.updateWindowDimensions.bind(this);
  }

  componentDidMount() {
    this.renderer = createFireRenderer(this.refs.canvas, this.pallet);
    if (!this.renderer) {
      console.error("This demo needs WebGL2");
      return;
    }

    this.rAF = requestAnimationFrame(() => this.updateAnimationState());
    this.updateWindowDimensions();
    window.addEventListener("resize", this.updateWindowDimensions);
  }

  updateWindowDimensions() {
    this.setState({ width: window.innerWidth, height: window.innerHeight });
  }

  componentWillUnmount() {
    cancelAnimationFrame(this.rAF);
    window.removeEventListener("resize", this.updateWindowDimensions);
    if (this.renderer) {
      this.renderer.destroy();
    }
  }

  updateAnimationState() {
    this.renderer.render(this.getWidth(), this.getHeight(), this.getPixelSize());

    this.rAF = requestAnimationFrame(() => this.updateAnimationState());
  }

  getWidth() {
    const { width } = this.state;
    const pixelSize = this.getPixelSize();
    return Math.ceil(width / pixelSize);
  }

  getHeight() {
    const { height } = this.state;
    const pixelSize = this.getPixelSize();
    return Math.max(1, Math.ceil(height / pixelSize));
  }

  getPixelSize() {
    return this.state.pixelSize;
  }

  changePixelSize(event) {
    // Keep the text as typed, so the box can be cleared and retyped
    const pixelSizeText = event.target.value;
    const pixelSize = parseInt(pixelSizeText, 10);
    this.setState({ pixelSizeText });
    if (pixelSize >= 1) {
      this.setState({ pixelSize: Math.min(pixelSize, 100) });
    }
  }

  // On leaving the box, show the size actually in use
  finishPixelSize() {
    this.setState(({ pixelSize }) => ({ pixelSizeText: String(pixelSize) }));
  }

  render() {
    const { width, height, pixelSizeText } = this.state;

    return (
      <div>
		<div className="controls">
			<label for="pixelsize">Pixel Size</label>
			<input id="pixelsize" type="number" min="1" max="100" value={pixelSizeText} onChange={(e) => this.changePixelSize(e)} onBlur={() => this.finishPixelSize()} />
			<small>Font: <a href="https://www.dafont.com/amazdoom.font">AmazDooM</a> by Amazingmax, <a href="https://creativecommons.org/licenses/by-nc/3.0/">CC BY-NC 3.0</a></small>
		</div>
        <div className="canvasWrapper">
          <canvas ref="canvas" width={width} height={height} />
        </div>
        <Title />
      </div>
    );
  }
}

export default App;
