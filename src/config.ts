/** Site-wide settings. Change these instead of hunting through components. */
export const AUTHOR = {
  github: 'iagoesteevezz',
  get url() {
    return `https://github.com/${this.github}`;
  },
  get avatar() {
    return `https://github.com/${this.github}.png?size=96`;
  },
};
